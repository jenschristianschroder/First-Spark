import {briefingCommand,BriefingError,copyInstructions,ensureBriefingFits} from './briefing-api.ts';
import {createInstructions,migrateInstructions,BriefingValidationError} from './briefing.ts';
import type {BriefingGenerator} from './briefing.ts';
import {briefingStop,resumeRecoverableStall} from './instruction-controller.ts';
import {createModel,validateModel} from '../public/policy.mjs';
import {createWorld,stepWorld,observe,legalActions,validateConfig,addEvent,enableDevelopment,RULES_VERSION} from './engine.ts';
import {DevelopmentError,validateAllocation,quoteBuild,queueBuild,effects,CATALOG_VERSION,PROPERTIES,migrateDevelopment} from './development.ts';
import {describeWorld,syntheticVisuals} from './visuals.ts';
import type {Run,World,Model} from './types.ts';
import type {SqlStore} from '../db/store.ts';
import {aiState,validateAiConfig} from './world-ai.ts';
import type {AiGenerator,AiAvailability} from './world-ai.ts';
import {evaluateWorldAI} from './world-ai-job.ts';
import {validateLabConfig,createLabWorld,labCase,caseCount,LabError} from './simulation-lab.ts';
import {labViewState} from './lab-view.ts';
import {controlLab} from './lab-api.ts';
import type {LabLaunch} from './lab-api.ts';
export const SESSION_BUDGET_MS=240_000;
type SessionUser={id:string;email:string;emailVerified:boolean};
type Env={DB?:SqlStore;user?:SessionUser|null;FIRST_SPARK_ADMIN_EMAILS?:string;generateWorldAI?:AiGenerator;interpretBriefing?:BriefingGenerator;worldAiAvailability?:()=>Promise<AiAvailability>;startExperiment?:LabLaunch};
type Identity={id:string;email:string;admin:boolean};
class HttpError extends Error { status:number; constructor(status:number,message:string){super(message);this.status=status;} }
function json(value:unknown,status=200){return Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}
export function identity(_request:Request,env:Env):Identity {
  const {id,email,emailVerified}=env.user||{};
  if(!id||!email)throw new HttpError(401,'Sign in to open your practice world.');
  const allowed=(env.FIRST_SPARK_ADMIN_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
  return {id,email,admin:emailVerified===true&&allowed.includes(email.toLowerCase())};
}
function requireAdmin(user:Identity){if(!user.admin)throw new HttpError(403,'Administrator access is required.');}
function rowRun(row:Record<string,unknown>):Run {const run={...row,state:JSON.parse(String(row.state))} as unknown as Run;run.state.ai??=aiState(run.state.turn);return run;}
function view(run:Run){return {...run,state:labViewState(run.state),owner_id:undefined,lease:undefined,lease_until:undefined,visuals:describeWorld(run.state),legalActions:legalActions(run.state,run.state.agents[0]),observation:observe(run.state,run.state.agents[0])};}
async function body(request:Request,limit=100_000) {
  if(Number(request.headers.get('content-length'))>limit)throw new HttpError(413,'Request is too large.');
  const text=await request.text();if(text.length>limit)throw new HttpError(413,'Request is too large.');
  try{const value=JSON.parse(text);if(!value||typeof value!=='object'||Array.isArray(value))throw new Error();return value;}catch{throw new HttpError(400,'Invalid JSON request.');}
}
export async function modelFor(db:SqlStore,id:string,owner:string):Promise<Model> {
  const row=await db.prepare('SELECT weights FROM models WHERE id = $1 AND owner_id = $2').bind(id,owner).first<{weights:string}>();
  if(!row)throw new HttpError(404,'Model not found.');return validateModel(JSON.parse(row.weights));
}
export async function readRun(db:SqlStore,id:string,owner:string):Promise<Run> {
  const row=await db.prepare('SELECT * FROM runs WHERE id = $1 AND owner_id = $2').bind(id,owner).first<Record<string,unknown>>();
  if(!row)throw new HttpError(404,'Run not found.');
  let run=rowRun(row),migrated=false,policyMigrated=false;
  for(const a of run.state.agents)if(a.development){try{migrated=migrateDevelopment(a.development)||migrated;}catch{throw new HttpError(409,'Unsupported property catalog.');}if(!a.instructions){a.instructions=createInstructions();migrated=true;}else{try{policyMigrated=migrateInstructions(a.instructions,a.delivered)||policyMigrated;}catch{throw new HttpError(409,'Unsupported instruction policy.');}}}
  if(migrated||policyMigrated){
    run.state.rulesVersion=RULES_VERSION;run.state.ai!.pending=null;run.status='paused';run.lease=null;run.lease_until=0;
    run.reason=policyMigrated?'Agent observations upgraded. The previous policy is archived; start fresh practice. Properties and earned progress are preserved.':'Agent updated. Add a briefing before resuming.';
    if(policyMigrated&&run.state.practice){run.state.practice.retiredReason='This practice used the previous policy version. Start fresh practice from the source agent.';run.state.practice.pending=null;}
    addEvent(run.state,run.reason);if(!await saveRun(db,run,run.revision))return readRun(db,id,owner);
  }
  const pending=run.state.briefingAudit?.pending;if(pending&&pending.expiresAt<Date.now()){run.state.briefingAudit!.pending=null;if(!await saveRun(db,run,run.revision))return readRun(db,id,owner);}
  if(run.status==='running'&&run.lease_until<Date.now()) {
    if(run.state.lab?.execution){run.elapsed_ms=run.state.lab.execution.baseElapsed+Math.max(0,Date.now()-run.state.lab.execution.startedAt);run.state.lab.execution=null;}
    const next={...run,status:'paused' as const,lease:null,lease_until:0,reason:'Execution was interrupted. Resume from the last saved turn.'};
    if(await saveRun(db,next,run.revision))run=next;
  }
  return run;
}
export async function saveRun(db:SqlStore,run:Run,expected:number):Promise<boolean> {
  const now=Date.now();
  const result=await db.prepare('UPDATE runs SET state=$1, revision=revision+1, status=$2, model_id=$3, pace=$4, horizon=$5, elapsed_ms=$6, timed_turns=$7, reason=$8, lease=$9, lease_until=$10, updated_at=$11, config_version=$12, last_command=$13 WHERE id=$14 AND owner_id=$15 AND revision=$16').bind(JSON.stringify(run.state),run.status,run.model_id,run.pace,run.horizon,run.elapsed_ms,run.timed_turns,run.reason,run.lease,run.lease_until,now,run.config_version,run.last_command,run.id,run.owner_id,expected).run();
  if(result.changes){run.revision=expected+1;run.updated_at=now;return true;}return false;
}
async function insertRun(db:SqlStore,run:Run) {
  await db.prepare('INSERT INTO runs (id,owner_id,mode,name,state,revision,status,model_id,pace,horizon,elapsed_ms,reason,lease,lease_until,created_at,updated_at,config_version,last_command) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) ON CONFLICT DO NOTHING').bind(run.id,run.owner_id,run.mode,run.name,JSON.stringify(run.state),run.revision,run.status,run.model_id,run.pace,run.horizon,run.elapsed_ms,run.reason,run.lease,run.lease_until,run.created_at,run.updated_at,run.config_version,run.last_command).run();
}
function freshRun(owner:string,model:string,mode:Run['mode']='practice',seed=42,count=1,state?:World):Run {
  const now=Date.now();return {id:crypto.randomUUID(),owner_id:owner,mode,name:mode==='admin'?'Simulation test':'First steps',state:{...(state||createWorld(seed,count,count>1?32:12)),ai:aiState(state?.turn??0)},revision:0,status:'paused',model_id:model,pace:mode==='admin'?100:1,horizon:600,elapsed_ms:0,timed_turns:0,reason:null,lease:null,lease_until:0,created_at:now,updated_at:now,config_version:1,last_command:null};
}
async function ensureProfile(db:SqlStore,user:Identity) {
  let profile=await db.prepare('SELECT * FROM profiles WHERE id=$1').bind(user.id).first<{id:string;baseline_id:string;active_model_id:string}>();
  if(!profile) {
    const baseline=`baseline:${user.id}`,seed=crypto.getRandomValues(new Uint32Array(1))[0],now=Date.now();
    await db.batch([
      db.prepare('INSERT INTO models (id,owner_id,label,weights,examples,created_at) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING').bind(baseline,user.id,'Untrained baseline',JSON.stringify(createModel(seed)),0,now),
      db.prepare('INSERT INTO profiles (id,baseline_id,active_model_id,created_at) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING').bind(user.id,baseline,baseline,now),
    ]);
    profile={id:user.id,baseline_id:baseline,active_model_id:baseline};
  }
  const homeId=`development:${user.id}`;
  const home=await db.prepare('SELECT id FROM runs WHERE id=$1 AND owner_id=$2').bind(homeId,user.id).first();
  if(!home){const run=freshRun(user.id,profile.baseline_id);run.id=homeId;run.name='Spark’s world';enableDevelopment(run.state,'player');await insertRun(db,run);}
  return {...profile,homeRunId:homeId};
}
async function trace(db:SqlStore,run:Run,action:number|null) {
  const id=`${run.id}:${run.state.turn}`;
  await db.prepare('INSERT INTO traces (id,run_id,owner_id,turn,state,action,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT DO NOTHING').bind(id,run.id,run.owner_id,run.state.turn,JSON.stringify(run.state),action,Date.now()).run();
}
export async function executeRun(db:SqlStore,id:string,owner:string,token:string,generate?:AiGenerator) {
  const began=Date.now();let baseElapsed=0,aiWaitMs=0;
  try {
    let run=await readRun(db,id,owner);baseElapsed=run.elapsed_ms;
    const policy=await modelFor(db,run.model_id,owner),startTurn=run.state.turn;
    while(Date.now()-began<SESSION_BUDGET_MS-600) {
      run=await readRun(db,id,owner);
      if(run.status!=='running'||run.lease!==token)return;
      const expected=run.revision,elapsed=Date.now()-began;
      const due=Math.min(run.horizon,startTurn+Math.floor((elapsed-aiWaitMs)/1000*run.pace));
      const ai=run.state.ai!;
      if(ai.config.enabled&&(ai.pending||(due>run.state.turn&&run.state.turn+1>=ai.nextTurn))) {
        if(SESSION_BUDGET_MS-elapsed<ai.config.timeoutSeconds*1000+2000)break;
        const waiting=Date.now();
        const continued=await evaluateWorldAI(db,run,generate,{read:()=>readRun(db,id,owner),save:(r,v)=>saveRun(db,r,v)},()=>baseElapsed+Date.now()-began);
        aiWaitMs+=Date.now()-waiting;
        if(!continued)return;
        continue;
      }
      const turns=Math.min(25,due-run.state.turn,ai.config.enabled?ai.nextTurn-1-run.state.turn:Infinity);
      if(turns>0) {
        if(run.state.agents.length===1&&run.state.turn%10===0)await trace(db,run,null);
        let advanced=0;for(let i=0;i<turns;i++){stepWorld(run.state,policy);advanced++;if(run.mode!=='admin'&&briefingStop(run.state))break;}
        run.elapsed_ms=baseElapsed+Date.now()-began;run.timed_turns+=advanced;
        if(run.mode!=='admin'&&briefingStop(run.state)){run.status='paused';run.reason=briefingStop(run.state);run.lease=null;run.lease_until=0;}
        if(run.state.turn>=run.horizon){run.status='completed';run.reason='Reached the requested simulation horizon.';run.lease=null;run.lease_until=0;}
        if(!await saveRun(db,run,expected))return;
        if(run.status!=='running')return;
      }
      await new Promise(resolve=>setTimeout(resolve,Math.min(200,Math.max(20,1000/run.pace))));
    }
    run=await readRun(db,id,owner);
    if(run.status==='running'&&run.lease===token){const expected=run.revision;run.status='paused';run.reason='4-minute server session finished. Resume to continue from this turn.';run.lease=null;run.lease_until=0;run.elapsed_ms=baseElapsed+Date.now()-began;await saveRun(db,run,expected);}
  } catch(error) {
    const run=await readRun(db,id,owner).catch(()=>null);
    if(run&&run.lease===token){const expected=run.revision;run.status='paused';run.reason='Execution interrupted. Saved turns are retained; resume to retry.';run.lease=null;run.lease_until=0;run.elapsed_ms=baseElapsed+Date.now()-began;await saveRun(db,run,expected);}
    console.error('Simulation job failed',error instanceof Error?error.message:'Unknown failure');
  }
}
export async function gameApi(request:Request,env:Env,ctx:{waitUntil:(promise:Promise<unknown>)=>void}):Promise<Response> {
  try {
    const user=identity(request,env),db=env.DB;
    if(!db)throw new HttpError(503,'World storage is not configured.');
    const url=new URL(request.url),path=url.pathname.replace('/api/game','');
    if(request.method!=='GET') {
      const origin=request.headers.get('origin');
      if(origin&&origin!==url.origin)throw new HttpError(403,'Cross-origin commands are not allowed.');
      if(!request.headers.get('content-type')?.includes('application/json'))throw new HttpError(415,'Use JSON commands.');
    }
    if(path==='/world-ai/status'&&request.method==='GET'){requireAdmin(user);return json(env.worldAiAvailability?await env.worldAiAvailability():{ready:false,transport:'gateway',message:'OpenAI provider is not configured.'});}
    if(path==='/experiments'&&request.method==='GET'){
      requireAdmin(user);const result=await db.prepare("SELECT id,name,status,revision,updated_at FROM runs WHERE owner_id=$1 AND state::jsonb ? 'lab' ORDER BY updated_at DESC LIMIT 100").bind(user.id).all();return json(result.rows);
    }
    if(path==='/experiments'&&request.method==='POST'){
      requireAdmin(user);const b=await body(request),config=validateLabConfig(b.config),profile=await ensureProfile(db,user);
      if(typeof b.requestId!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(b.requestId))throw new LabError('Provide a simulation request identifier.');
      const id=`lab:${user.id}:${b.requestId}`,existing=await db.prepare('SELECT * FROM runs WHERE id=$1 AND owner_id=$2').bind(id,user.id).first<Record<string,unknown>>();
      if(existing){const prior=rowRun(existing);if(JSON.stringify(prior.state.lab?.config)!==JSON.stringify(config))throw new LabError('This request identifier was already used with other settings.',409);return json(view(prior));}
      const source=await readRun(db,profile.homeRunId,user.id),agent=source.state.agents[0];
      if(agent.development?.pending||agent.instructions?.pending)throw new LabError('Activate Spark’s pending build or briefing before taking a test snapshot.',409);
      const count=await db.prepare("SELECT COUNT(*)::int AS n FROM runs WHERE owner_id=$1 AND state::jsonb ? 'lab'").bind(user.id).first<{n:number}>();
      if((count?.n||0)>=100)throw new LabError('This prototype retains up to 100 bot simulation series. Export reports before extending the retention limit.');
      const state=createLabWorld(config,{runId:source.id,revision:source.revision,agent}),run=freshRun(user.id,source.model_id,'admin',config.seeds[0],config.population,state);
      run.id=id;run.name=`${config.population} agents · ${config.horizon.toLocaleString('en-US')} turns · ${config.mode==='needs'?'survive and prosper':config.mode==='persistent'?config.development:'baseline'} · frames ${config.toolsEnabled?'on':'off'} · ${config.includeSpark?'Spark included':'bots only'} · ${caseCount(state.lab!)} trials`;run.horizon=config.horizon;run.pace=config.pace;
      await insertRun(db,run);return json(view(run),201);
    }
    if(path==='/bootstrap'&&request.method==='GET') {
      const profile=await ensureProfile(db,user);
      const [models,runs,evaluation,baseline,active]=await Promise.all([
        db.prepare('SELECT id,label,examples,created_at FROM models WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 30').bind(user.id).all(),
        db.prepare("SELECT id,name,mode,status,pace,horizon,updated_at FROM runs WHERE owner_id=$1 AND NOT (state::jsonb ? 'lab') ORDER BY updated_at DESC LIMIT 30").bind(user.id).all(),
        db.prepare('SELECT result FROM evaluations WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 1').bind(user.id).first<{result:string}>(),
        modelFor(db,profile.baseline_id,user.id),modelFor(db,profile.active_model_id,user.id)
      ]);
      return json({userId:user.id,admin:user.admin,profile,models:models.rows,runs:runs.rows,baseline,active,evaluation:evaluation?JSON.parse(evaluation.result):null,catalog:{version:CATALOG_VERSION,properties:PROPERTIES},capabilities:{sessionBudgetSeconds:SESSION_BUDGET_MS/1000,freshAI:Boolean(env.generateWorldAI),multiplayer:false}});
    }
    if(path==='/runs'&&request.method==='POST') {
      const b=await body(request),profile=await ensureProfile(db,user),mode=b.mode==='admin'?'admin':'practice';
      if(mode==='admin')requireAdmin(user);
      const count=mode==='admin'?Number(b.count||1):1,seed=Number(b.seed??42);
      if(!Number.isInteger(count)||count<1||count>100||!Number.isInteger(seed)||seed<0||seed>2147483647)throw new HttpError(400,'Use 1–100 agents and a valid nonnegative seed.');
      const source=await readRun(db,typeof b.sourceRunId==='string'?b.sourceRunId:profile.homeRunId,user.id);if(source.mode==='admin')requireAdmin(user);
      if(source.state.lab)throw new LabError('Use Replay trial in Bot simulations to copy a test with its economy and frozen settings.');
      if(source.state.agents[0].development?.pending||source.state.agents[0].instructions?.pending)throw new HttpError(409,'Activate the pending build before copying this world.');
      const modelId=source.model_id;await modelFor(db,modelId,user.id);
      const run=freshRun(user.id,modelId,mode,seed,count);
      enableDevelopment(run.state,'sandbox',source.state.agents[0].development);copyInstructions(source.state,run.state);run.name=mode==='admin'?'Simulation test':'Build test';
      if(b.config){requireAdmin(user);run.state.config=validateConfig(b.config);run.state.nextRegeneration=run.state.config.regeneration;}
      await insertRun(db,run);return json(view(run),201);
    }
    if(['/models','/evaluate'].includes(path)&&request.method==='POST')throw new HttpError(410,'Demonstration training has been replaced by property allocation.');
    const match=path.match(/^\/runs\/([^/]+)(?:\/(control|traces|fork|ai-events|build-quote|build|compare|briefing-review|briefing|practice|practice-batch|practice-learn|practice-adopt|practice-evaluate|lab-report|lab-replay))?$/);
    if(match) {
      const id=decodeURIComponent(match[1]),op=match[2],run=await readRun(db,id,user.id);
      if(run.mode==='admin')requireAdmin(user);
      if(request.method==='GET'&&!op){const result=view(run);return json(url.searchParams.has('fixture')?{...result,visuals:[...result.visuals,...syntheticVisuals(run.state.size,url.searchParams.get('fixture')==='dense')]}:result);}
      if(run.state.lab){
        requireAdmin(user);
        if(request.method==='GET'&&op==='lab-report'){const lab=run.state.lab;return json({id:run.id,name:run.name,status:run.status,exportedAt:new Date().toISOString(),complete:lab.results.length===caseCount(lab),completedTrials:lab.results.length,totalTrials:caseCount(lab),labVersion:lab.version,serverBudgetSeconds:lab.budgetSeconds??lab.config.budgetSeconds,rulesVersion:run.state.rulesVersion,config:lab.config,source:{runId:lab.source.runId,revision:lab.source.revision,policyVersion:lab.source.agent.instructions?.policy.version,policyUpdates:lab.source.agent.instructions?.policy.updates},results:lab.results,caseIndex:lab.caseIndex,turn:run.state.turn,elapsedMs:run.elapsed_ms,timedTurns:run.timed_turns,worldAI:'disabled',participants:lab.version==='spark-lab-v3'?'One owner; needs-based bots with utility planning and outcome memory':'One owner; reference bots and optional frozen Spark copy',rewards:'isolated; never adopted into the player world'});}
        if(request.method==='POST'&&op==='control')return json(view(await controlLab(run,await body(request),{read:()=>readRun(db,id,user.id),save:(r,v)=>saveRun(db,r,v),model:()=>modelFor(db,run.model_id,user.id)},env.startExperiment)));
        if(request.method==='POST'&&op==='lab-replay'){
          const b=await body(request),lab=run.state.lab,index=Number(b.index);
          if(!Number.isInteger(index)||index<0||index>=caseCount(lab)||typeof b.requestId!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(b.requestId))throw new LabError('Select a valid trial to replay.');
          const item=labCase(lab.config,index),state=createLabWorld({...lab.config,seeds:[item.seed],profiles:[item.profile]},lab.source),copy=freshRun(user.id,run.model_id,'admin',item.seed,lab.config.population,state);
          copy.id=`lab:${user.id}:${b.requestId}`;copy.name=`Bot replay · seed ${item.seed} · ${item.profile}`;copy.horizon=lab.config.horizon;copy.pace=lab.config.pace;
          const prior=await db.prepare('SELECT * FROM runs WHERE id=$1 AND owner_id=$2').bind(copy.id,user.id).first<Record<string,unknown>>();
          if(prior){const existing=rowRun(prior),other=existing.state.lab;if(!other||JSON.stringify(other.config)!==JSON.stringify(state.lab!.config)||other.source.runId!==lab.source.runId||other.source.revision!==lab.source.revision)throw new LabError('This request identifier was already used for another replay.',409);return json(view(existing));}
          const count=await db.prepare("SELECT COUNT(*)::int AS n FROM runs WHERE owner_id=$1 AND state::jsonb ? 'lab'").bind(user.id).first<{n:number}>();if((count?.n||0)>=100)throw new LabError('This prototype retains up to 100 bot simulation series.');
          await insertRun(db,copy);return json(view(copy),201);
        }
        throw new LabError('Bot simulation settings and player snapshots are frozen. Use the simulation controls or create a new series.');
      }
      if(request.method==='GET'&&op==='ai-events'){requireAdmin(user);const result=await db.prepare('SELECT id,turn,config_version,model,prompt_version,status,proposal,explanation,metrics,created_at FROM world_ai_events WHERE run_id=$1 AND owner_id=$2 ORDER BY created_at DESC LIMIT 20').bind(id,user.id).all();return json(result.rows);}
      if(request.method==='GET'&&op==='traces') {const rows=await db.prepare('SELECT id,turn,action,created_at FROM traces WHERE run_id=$1 AND owner_id=$2 ORDER BY turn DESC LIMIT 20').bind(id,user.id).all();return json(rows.rows);}
      if(request.method==='POST'&&op&&['briefing-review','briefing','practice','practice-batch','practice-learn','practice-adopt','practice-evaluate'].includes(op)){
        const result=await briefingCommand(op,run,await body(request,op==='practice-learn'?1_500_000:100_000),{read:id=>readRun(db,id,user.id),save:(r,v)=>saveRun(db,r,v),insert:r=>insertRun(db,r),model:()=>modelFor(db,run.model_id,user.id),interpret:env.interpretBriefing});return json(view(result));
      }
      if(request.method==='POST'&&op==='fork')throw new HttpError(410,'Correction lessons have been replaced by build comparisons.');
      if(request.method==='POST'&&['build-quote','build','compare'].includes(op||'')) {
        const b=await body(request),a=run.state.agents[0],d=a.development;
        if(run.state.practice||run.state.briefingAudit?.pending)throw new HttpError(409,'Finish the briefing review or edit the source agent outside practice.');
        if(!d)throw new HttpError(400,'This is an archived teaching run. Open your agent world to allocate properties.');
        if(op==='build') {
          if(typeof b.requestId!=='string'||!b.requestId.trim()||b.requestId.length>100)throw new HttpError(400,'A build command identifier is required.');
          const receipt=d.receipts.find(r=>r.requestId===b.requestId);
          if(receipt){const allocation=validateAllocation(b.allocation,d);if(JSON.stringify(allocation)!==JSON.stringify(receipt.allocation)||b.quotedCost!==receipt.cost)throw new HttpError(409,'This command identifier was already used for a different build.');return json({...view(run),buildReceipt:receipt});}
        }
        if(run.status==='running')throw new HttpError(409,'Pause the simulation before reviewing a build.');
        if(b.revision!==run.revision)throw new HttpError(409,'The world has changed. Review the build again.');
        if(op==='compare') {
          if(d.pending)throw new HttpError(409,'Activate the pending build before comparing.');
          const allocation=validateAllocation(b.allocation,d);ensureBriefingFits(run,allocation);
          if(effects(allocation).capacity<a.cargo)throw new DevelopmentError('Deposit cargo before testing a smaller capacity.');
          const policy=await modelFor(db,run.model_id,user.id),started=Date.now(),turns=120;
          const sample=(proposed:boolean)=>{const world=structuredClone(run.state),agent=world.agents[0];for(const other of world.agents)if(other.development)other.development.scope='sandbox';
            if(proposed){agent.development!.allocation=allocation;agent.capacity=effects(allocation).capacity;agent.energy=Math.min(agent.energy,effects(allocation).maxEnergy);}
            const delivered=agent.delivered,recoveries=agent.recoveries;for(let i=0;i<turns;i++)stepWorld(world,policy);
            return {delivered:agent.delivered-delivered,recoveries:agent.recoveries-recoveries,energy:agent.energy,cargo:agent.cargo,x:agent.x,y:agent.y};};
          return json({revision:run.revision,seed:run.state.seed,startTurn:run.state.turn,turns,modelId:run.model_id,catalogVersion:d.catalogVersion,rulesVersion:RULES_VERSION,current:sample(false),proposed:sample(true),elapsedMs:Date.now()-started,worldAI:'fixed snapshot; no fresh calls',rewards:'discarded'});
        }
        const quote=quoteBuild(d,b.allocation,a.cargo,run.state.turn,run.revision);ensureBriefingFits(run,quote.allocation);
        if(op==='build-quote')return json(quote);
        if(b.catalogVersion!==quote.catalogVersion||b.quotedCost!==quote.cost)throw new HttpError(409,'The quote changed. Review the build again.');
        const receipt=queueBuild(d,quote,b.requestId);
        if(!receipt)return json({...view(run),buildReceipt:null});
        addEvent(run.state,`Build ${receipt.buildRevision} queued for turn ${receipt.effectiveTurn}${receipt.cost?` · ${receipt.cost} research spent`:''}.`);
        if(!await saveRun(db,run,run.revision))throw new HttpError(409,'Another command changed the world. Review the build again.');
        return json({...view(run),buildReceipt:receipt});
      }
      if(request.method==='POST'&&op==='control') {
        const b=await body(request);
        if(run.state.practice)throw new HttpError(400,'Use practice batches for this isolated learning session.');
        if(run.state.briefingAudit?.pending)throw new HttpError(409,'Wait for the briefing review to finish.');
        if(typeof b.requestId!=='string'||b.requestId.length>100)throw new HttpError(400,'A command identifier is required.');
        if(run.last_command===b.requestId)return json(view(run));
        if(b.revision!==run.revision&&!['pause','stop'].includes(b.operation))throw new HttpError(409,'The world has changed. Refresh and try again.');
        const expected=run.revision;run.last_command=b.requestId;
        if(b.operation==='pause'||b.operation==='stop') {run.status=b.operation==='stop'?'stopped':'paused';run.reason=b.operation==='stop'?'Stopped by you.':'Paused by you.';run.lease=null;run.lease_until=0;run.state.ai!.pending=null;}
        else if(b.operation==='start'||b.operation==='ai-step'||(b.operation==='step'&&run.state.ai!.config.enabled)) {
          if(run.status==='running')return json(view(run));
          if(b.operation==='start'&&run.mode!=='admin'&&run.state.agents[0].instructions&&!run.state.agents[0].instructions.active&&!run.state.agents[0].instructions.pending)throw new HttpError(400,'Add and review a briefing on the Agent screen before deploying.');
          if(b.operation==='start')resumeRecoverableStall(run.state);
          if(b.operation==='start'&&run.mode!=='admin'&&briefingStop(run.state)&&!run.state.agents[0].instructions?.pending)throw new HttpError(400,'The briefing is completed or stalled. Practice or apply a new briefing before deploying.');
          const single=b.operation==='ai-step'||b.operation==='step';
          if(b.operation==='ai-step'){requireAdmin(user);if(run.mode!=='admin'||!run.state.ai!.config.enabled)throw new HttpError(400,'Enable world AI on an admin test first.');run.state.ai!.nextTurn=run.state.turn+1;}
          const pace=single?1:Number(b.pace??run.pace),horizon=single?run.state.turn+1:Number(b.horizon??run.horizon);
          if(run.state.ai!.config.enabled&&pace>10)throw new HttpError(400,'Fresh OpenAI simulations support requested 1x or 10x pace.');
          if(![1,10,100].includes(pace)||!Number.isSafeInteger(horizon)||horizon<=run.state.turn||horizon>Math.min(2147483647,run.state.turn+21600))throw new HttpError(400,'Choose 1x, 10x or 100x and a future horizon at most 21,600 turns beyond the current turn.');
          if(pace>1){requireAdmin(user);if(run.state.agents[0].development?.scope==='player')throw new HttpError(400,'Use an isolated admin test for accelerated simulation.');}
          run.pace=pace;run.horizon=horizon;run.status='running';run.reason=null;run.lease=crypto.randomUUID();run.lease_until=Date.now()+SESSION_BUDGET_MS+30_000;
        } else {
          if(run.status==='running')throw new HttpError(409,'Pause this server run before editing.');
          if(b.operation==='teach')throw new HttpError(410,'Demonstrations have been replaced by property allocation.');
          if(b.operation==='step') {
            await trace(db,run,null);stepWorld(run.state,await modelFor(db,run.model_id,user.id));run.status='paused';run.reason=briefingStop(run.state);
          } else if(b.operation==='ai-config'){requireAdmin(user);if(run.mode!=='admin')throw new HttpError(400,'World AI settings require an isolated admin test.');const next=validateAiConfig(b.config,run.state);const ai=run.state.ai!;if(next.enabled!==ai.config.enabled||next.interval!==ai.config.interval)ai.nextTurn=run.state.turn+next.interval;ai.config=next;ai.pending=null;run.config_version++;if(next.enabled&&run.pace>10)run.pace=10;addEvent(run.state,`OpenAI world configuration ${run.config_version} applies to future evaluations.`);}
          else if(b.operation==='config') {requireAdmin(user);if(run.state.agents[0].development?.scope==='player')throw new HttpError(400,'World parameter changes require an isolated test.');const next=validateConfig(b.config);if(next.regeneration!==run.state.config.regeneration)run.state.nextRegeneration=run.state.turn+next.regeneration;run.state.config=next;run.config_version++;addEvent(run.state,`Configuration ${run.config_version} applies from turn ${run.state.turn+1}.`);}
          else if(b.operation==='model') {if(run.state.agents[0].development)throw new HttpError(410,'Use instruction practice to update this agent’s policy.');await modelFor(db,b.modelId,user.id);run.model_id=b.modelId;addEvent(run.state,'Selected model activated for future practice decisions.');}
          else throw new HttpError(400,'Unknown command.');
        }
        if(!await saveRun(db,run,expected))throw new HttpError(409,'Another command changed this run. Refresh and try again.');
        if(b.operation==='model')await db.prepare('UPDATE profiles SET active_model_id=$1 WHERE id=$2').bind(run.model_id,user.id).run();
        if(run.status==='running'&&run.lease)ctx.waitUntil(executeRun(db,run.id,user.id,run.lease,env.generateWorldAI));
        return json(view(run));
      }
    }
    throw new HttpError(404,'Endpoint not found.');
  } catch(error) {
    const status=error instanceof HttpError||error instanceof BriefingError||error instanceof LabError?error.status:error instanceof DevelopmentError||error instanceof BriefingValidationError?400:error instanceof Error&&(/model|weights|Hazard|regeneration|World AI/.test(error.message))?400:500;
    if(status===500)console.error(error);
    return json({error:status===500?'The server could not complete this request. Try again.':error instanceof Error?error.message:'Request failed.'},status);
  }
}
