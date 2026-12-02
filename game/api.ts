import {createModel,validateModel,ACTIONS} from '../public/policy.mjs';
import {createWorld,stepWorld,observe,legalActions,evaluate,validateConfig,addEvent} from './engine.ts';
import {describeWorld,syntheticVisuals} from './visuals.ts';
import type {Run,World,Model,Evaluation} from './types.ts';
import type {SqlStore} from '../db/store.ts';
import {aiState,validateAiConfig} from './world-ai.ts';
import type {AiGenerator,AiAvailability} from './world-ai.ts';
import {evaluateWorldAI} from './world-ai-job.ts';
export const SESSION_BUDGET_MS=240_000;
type SessionUser={id:string;email:string;emailVerified:boolean};
type Env={DB?:SqlStore;user?:SessionUser|null;FIRST_SPARK_ADMIN_EMAILS?:string;generateWorldAI?:AiGenerator;worldAiAvailability?:()=>Promise<AiAvailability>};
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
function view(run:Run){return {...run,owner_id:undefined,lease:undefined,lease_until:undefined,visuals:describeWorld(run.state),legalActions:legalActions(run.state,run.state.agents[0]),observation:observe(run.state,run.state.agents[0])};}
async function body(request:Request) {
  if(Number(request.headers.get('content-length'))>100_000)throw new HttpError(413,'Request is too large.');
  const text=await request.text();if(text.length>100_000)throw new HttpError(413,'Request is too large.');
  try{return JSON.parse(text);}catch{throw new HttpError(400,'Invalid JSON request.');}
}
async function modelFor(db:SqlStore,id:string,owner:string):Promise<Model> {
  const row=await db.prepare('SELECT weights FROM models WHERE id = $1 AND owner_id = $2').bind(id,owner).first<{weights:string}>();
  if(!row)throw new HttpError(404,'Model not found.');return validateModel(JSON.parse(row.weights));
}
async function readRun(db:SqlStore,id:string,owner:string):Promise<Run> {
  const row=await db.prepare('SELECT * FROM runs WHERE id = $1 AND owner_id = $2').bind(id,owner).first<Record<string,unknown>>();
  if(!row)throw new HttpError(404,'Run not found.');
  let run=rowRun(row);
  if(run.status==='running'&&run.lease_until<Date.now()) {
    const next={...run,status:'paused' as const,lease:null,lease_until:0,reason:'Execution was interrupted. Resume from the last saved turn.'};
    if(await saveRun(db,next,run.revision))run=next;
  }
  return run;
}
async function saveRun(db:SqlStore,run:Run,expected:number):Promise<boolean> {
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
  const existing=await db.prepare('SELECT id FROM runs WHERE owner_id=$1 AND mode=$2 LIMIT 1').bind(user.id,'practice').first();
  if(!existing){const run=freshRun(user.id,profile.active_model_id);run.id=`practice:${user.id}`;await insertRun(db,run);}
  return profile;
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
        for(let i=0;i<turns;i++)stepWorld(run.state,policy);
        run.elapsed_ms=baseElapsed+Date.now()-began;run.timed_turns+=turns;
        if(run.state.turn>=run.horizon){run.status='completed';run.reason='Reached the requested simulation horizon.';run.lease=null;run.lease_until=0;}
        if(!await saveRun(db,run,expected))return;
        if(run.status==='completed')return;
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
    if(path==='/bootstrap'&&request.method==='GET') {
      const profile=await ensureProfile(db,user);
      const [models,runs,evaluation,baseline,active]=await Promise.all([
        db.prepare('SELECT id,label,examples,created_at FROM models WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 30').bind(user.id).all(),
        db.prepare('SELECT id,name,mode,status,pace,horizon,updated_at FROM runs WHERE owner_id=$1 ORDER BY updated_at DESC LIMIT 30').bind(user.id).all(),
        db.prepare('SELECT result FROM evaluations WHERE owner_id=$1 ORDER BY created_at DESC LIMIT 1').bind(user.id).first<{result:string}>(),
        modelFor(db,profile.baseline_id,user.id),modelFor(db,profile.active_model_id,user.id)
      ]);
      return json({userId:user.id,admin:user.admin,profile,models:models.rows,runs:runs.rows,baseline,active,evaluation:evaluation?JSON.parse(evaluation.result):null,capabilities:{sessionBudgetSeconds:SESSION_BUDGET_MS/1000,freshAI:Boolean(env.generateWorldAI),multiplayer:false}});
    }
    if(path==='/runs'&&request.method==='POST') {
      const b=await body(request),profile=await ensureProfile(db,user),mode=b.mode==='admin'?'admin':'practice';
      if(mode==='admin')requireAdmin(user);
      const count=mode==='admin'?Number(b.count||1):1,seed=Number(b.seed??42);
      if(!Number.isInteger(count)||count<1||count>100||!Number.isInteger(seed)||seed<0||seed>2147483647)throw new HttpError(400,'Use 1–100 agents and a valid nonnegative seed.');
      const modelId=b.modelId||profile.active_model_id;await modelFor(db,modelId,user.id);
      const run=freshRun(user.id,modelId,mode,seed,count);
      if(b.config){requireAdmin(user);run.state.config=validateConfig(b.config);run.state.nextRegeneration=run.state.config.regeneration;}
      await insertRun(db,run);return json(view(run),201);
    }
    if(path==='/models'&&request.method==='POST') {
      const b=await body(request),model=validateModel(b.model),id=crypto.randomUUID(),examples=Number(model.examples);
      if(!Number.isInteger(examples)||examples<1||examples>200)throw new HttpError(400,'A candidate needs 1–200 saved teaching examples.');
      const count=await db.prepare('SELECT COUNT(*)::int AS n FROM models WHERE owner_id=$1').bind(user.id).first<{n:number}>();
      if((count?.n||0)>=30)throw new HttpError(400,'The prototype retains up to 30 model versions.');
      const label=`Candidate ${count?.n||1}`;
      await db.prepare('INSERT INTO models (id,owner_id,label,weights,examples,created_at) VALUES ($1,$2,$3,$4,$5,$6)').bind(id,user.id,label,JSON.stringify(model),examples,Date.now()).run();
      return json({id,label,examples,created_at:Date.now()},201);
    }
    if(path==='/evaluate'&&request.method==='POST') {
      const b=await body(request),profile=await ensureProfile(db,user),model=await modelFor(db,b.modelId,user.id),baseline=await modelFor(db,profile.baseline_id,user.id);
      const started=Date.now(),seed=crypto.getRandomValues(new Uint32Array(1))[0],seeds=Array.from({length:10},(_,i)=>(seed+i*7919)>>>0);
      const result:Evaluation={modelId:b.modelId,baselineId:profile.baseline_id,trials:10,candidate:evaluate(model,seeds),baseline:evaluate(baseline,seeds),elapsedMs:Date.now()-started,createdAt:Date.now(),seeds};
      await db.prepare('INSERT INTO evaluations (id,owner_id,result,created_at) VALUES ($1,$2,$3,$4)').bind(crypto.randomUUID(),user.id,JSON.stringify(result),result.createdAt).run();
      return json(result);
    }
    const match=path.match(/^\/runs\/([^/]+)(?:\/(control|traces|fork|ai-events))?$/);
    if(match) {
      const id=decodeURIComponent(match[1]),op=match[2],run=await readRun(db,id,user.id);
      if(run.mode==='admin')requireAdmin(user);
      if(request.method==='GET'&&!op){const result=view(run);return json(url.searchParams.has('fixture')?{...result,visuals:[...result.visuals,...syntheticVisuals(run.state.size,url.searchParams.get('fixture')==='dense')]}:result);}
      if(request.method==='GET'&&op==='ai-events'){requireAdmin(user);const result=await db.prepare('SELECT id,turn,config_version,model,prompt_version,status,proposal,explanation,metrics,created_at FROM world_ai_events WHERE run_id=$1 AND owner_id=$2 ORDER BY created_at DESC LIMIT 20').bind(id,user.id).all();return json(result.rows);}
      if(request.method==='GET'&&op==='traces') {const rows=await db.prepare('SELECT id,turn,action,created_at FROM traces WHERE run_id=$1 AND owner_id=$2 ORDER BY turn DESC LIMIT 20').bind(id,user.id).all();return json(rows.rows);}
      if(request.method==='POST'&&op==='fork') {
        const b=await body(request),row=await db.prepare('SELECT state FROM traces WHERE id=$1 AND run_id=$2 AND owner_id=$3').bind(b.traceId,id,user.id).first<{state:string}>();
        if(!row)throw new HttpError(404,'That recorded moment is unavailable.');
        const state=JSON.parse(row.state) as World;if(state.agents.length!==1)throw new HttpError(400,'Correction lessons use a single-agent practice world.');
        const fork=freshRun(user.id,run.model_id,'practice',state.seed,1,state);fork.name=`Correction · turn ${state.turn}`;fork.horizon=state.turn+300;addEvent(fork.state,`Separate practice created from turn ${state.turn}.`);await insertRun(db,fork);return json(view(fork),201);
      }
      if(request.method==='POST'&&op==='control') {
        const b=await body(request);
        if(typeof b.requestId!=='string'||b.requestId.length>100)throw new HttpError(400,'A command identifier is required.');
        if(run.last_command===b.requestId)return json(view(run));
        if(b.revision!==run.revision&&!['pause','stop'].includes(b.operation))throw new HttpError(409,'The world has changed. Refresh and try again.');
        const expected=run.revision;run.last_command=b.requestId;let example;
        if(b.operation==='pause'||b.operation==='stop') {run.status=b.operation==='stop'?'stopped':'paused';run.reason=b.operation==='stop'?'Stopped by you.':'Paused by you.';run.lease=null;run.lease_until=0;run.state.ai!.pending=null;}
        else if(b.operation==='start'||b.operation==='ai-step'||(b.operation==='step'&&run.state.ai!.config.enabled)) {
          if(run.status==='running')return json(view(run));
          const single=b.operation==='ai-step'||b.operation==='step';
          if(b.operation==='ai-step'){requireAdmin(user);if(run.mode!=='admin'||!run.state.ai!.config.enabled)throw new HttpError(400,'Enable world AI on an admin test first.');run.state.ai!.nextTurn=run.state.turn+1;}
          const pace=single?1:Number(b.pace??run.pace),horizon=single?run.state.turn+1:Number(b.horizon??run.horizon);
          if(run.state.ai!.config.enabled&&pace>10)throw new HttpError(400,'Fresh OpenAI simulations support requested 1x or 10x pace.');
          if(![1,10,100].includes(pace)||!Number.isInteger(horizon)||horizon<=run.state.turn||horizon>21600)throw new HttpError(400,'Choose 1x, 10x or 100x and a future horizon up to 21,600 turns.');
          if(pace>1)requireAdmin(user);
          run.pace=pace;run.horizon=horizon;run.status='running';run.reason=null;run.lease=crypto.randomUUID();run.lease_until=Date.now()+SESSION_BUDGET_MS+30_000;
        } else {
          if(run.status==='running')throw new HttpError(409,'Pause this server run before editing or demonstrating.');
          if(b.operation==='teach'||b.operation==='step') {
            let manual:number|undefined;
            if(b.operation==='teach') {
              if(run.mode!=='practice'||run.state.agents.length!==1)throw new HttpError(400,'Demonstrations need a single-agent practice world.');
              if(!Number.isInteger(b.action)||b.action<0||b.action>7||!legalActions(run.state,run.state.agents[0])[b.action])throw new HttpError(400,'That action is not available here.');
              manual=b.action;example={id:b.requestId,input:observe(run.state,run.state.agents[0]),action:manual,turn:run.state.turn,runId:run.id,label:ACTIONS[manual!]};
            }
            await trace(db,run,manual??null);stepWorld(run.state,await modelFor(db,run.model_id,user.id),manual);run.status='paused';run.reason=null;
          } else if(b.operation==='ai-config'){requireAdmin(user);if(run.mode!=='admin')throw new HttpError(400,'World AI settings require an isolated admin test.');const next=validateAiConfig(b.config,run.state);const ai=run.state.ai!;if(next.enabled!==ai.config.enabled||next.interval!==ai.config.interval)ai.nextTurn=run.state.turn+next.interval;ai.config=next;ai.pending=null;run.config_version++;if(next.enabled&&run.pace>10)run.pace=10;addEvent(run.state,`OpenAI world configuration ${run.config_version} applies to future evaluations.`);}
          else if(b.operation==='config') {requireAdmin(user);const next=validateConfig(b.config);if(next.regeneration!==run.state.config.regeneration)run.state.nextRegeneration=run.state.turn+next.regeneration;run.state.config=next;run.config_version++;addEvent(run.state,`Configuration ${run.config_version} applies from turn ${run.state.turn+1}.`);}
          else if(b.operation==='model') {await modelFor(db,b.modelId,user.id);run.model_id=b.modelId;addEvent(run.state,'Selected model activated for future practice decisions.');}
          else throw new HttpError(400,'Unknown command.');
        }
        if(!await saveRun(db,run,expected))throw new HttpError(409,'Another command changed this run. Refresh and try again.');
        if(b.operation==='model')await db.prepare('UPDATE profiles SET active_model_id=$1 WHERE id=$2').bind(run.model_id,user.id).run();
        if(run.status==='running'&&run.lease)ctx.waitUntil(executeRun(db,run.id,user.id,run.lease,env.generateWorldAI));
        return json({...view(run),...(example?{example}:{})});
      }
    }
    throw new HttpError(404,'Endpoint not found.');
  } catch(error) {
    const status=error instanceof HttpError?error.status:error instanceof Error&&(/model|weights|Hazard|regeneration|World AI/.test(error.message))?400:500;
    if(status===500)console.error(error);
    return json({error:status===500?'The server could not complete this request. Try again.':error instanceof Error?error.message:'Request failed.'},status);
  }
}
