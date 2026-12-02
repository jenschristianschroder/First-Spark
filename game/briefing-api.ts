import {BRIEFING_PRESETS,MAX_BRIEFING_REQUESTS,instructionCapacity,validateBriefingText,validatePlan,interpretationSchema,freshGoalMemory} from './briefing.ts';
import type {BriefingGenerator,BriefingReview,PracticeBatch} from './briefing.ts';
import {stepWorld,addEvent} from './engine.ts';
import {briefingStop} from './instruction-controller.ts';
import {practiceWorld,createAssessment,assessPractice,recommendedPractice,PRACTICE_TURN_LIMIT} from './practice-evaluation.ts';
import {validateGoalPolicy,learnFromExperience} from '../public/goal-policy.mjs';
import type {Transition} from '../public/goal-policy.mjs';
import type {Run,Model} from './types.ts';
import {createHash} from 'node:crypto';
const policySignature=(policy:unknown)=>createHash('sha256').update(JSON.stringify(policy)).digest('hex');
export class BriefingError extends Error{status:number;constructor(status:number,message:string){super(message);this.status=status;}}
const fail=(status:number,message:string):never=>{throw new BriefingError(status,message);};
export function copyInstructions(source:Run['state'],target:Run['state']){for(const a of target.agents){a.instructions=structuredClone(source.agents[0].instructions);if(a.instructions){a.instructions.pending=null;a.instructions.memory=freshGoalMemory(a.delivered);delete a.instructions.archivedPolicy;}}}
export function ensureBriefingFits(run:Run,allocation:Record<string,number>){const a=run.state.agents[0],limits=instructionCapacity(a.development!,allocation);for(const brief of [a.instructions?.active,a.instructions?.pending])if(brief){try{validateBriefingText(brief.text,limits);validatePlan(brief.plan,limits);}catch{fail(400,'Shorten the active briefing before reducing comprehension.');}}}
type Services={save:(run:Run,revision:number)=>Promise<boolean>;read:(id:string)=>Promise<Run>;insert:(run:Run)=>Promise<void>;model:()=>Promise<Model>;interpret?:BriefingGenerator};
export async function briefingCommand(op:string,run:Run,b:Record<string,unknown>,svc:Services):Promise<Run>{
  const agent=run.state.agents[0],d=agent.development,i=agent.instructions;
  if(!d||!i)fail(400,'Open your agent world to use briefings.');
  const instructions=i!,development=d!;
  const persist=async(r:Run)=>{if(!await svc.save(r,r.revision))fail(409,'The world changed. Refresh and review again.');return r;};
  if(run.state.practice?.retiredReason)fail(409,run.state.practice.retiredReason);
  if(op==='practice-adopt'){
    if(typeof b.practiceId!=='string')fail(400,'Select a practice session.');
    const practice=await svc.read(b.practiceId as string),p=practice.state.practice;
    if(!p||p.sourceRunId!==run.id)fail(400,'This practice session belongs to another world.');
    if(p!.retiredReason||!p!.assessment)fail(409,p!.retiredReason||'Start fresh practice to measure this policy.');
    if(instructions.adoptedPractice===practice.id)return run;
    if(run.status==='running'||b.revision!==run.revision||development.pending||instructions.pending)fail(409,'Pause and refresh the world before adopting practice.');
    if(p!.pending||p!.rounds===0)fail(409,'Finish the pending learning batch first.');
    if(p!.sourceBriefingRevision!==instructions.revision||p!.sourceBuildRevision!==development.buildRevision||p!.sourcePolicyUpdates!==instructions.policy.updates)fail(409,'The briefing, build, or policy changed. Start fresh practice with the current agent.');
    if(p!.sourcePolicySignature!==policySignature(instructions.policy)||p!.sourceConfigVersion!==run.config_version)fail(409,'The source policy or world settings changed. Start fresh practice with the current agent.');
    if(b.experimentalLatest!==undefined&&typeof b.experimentalLatest!=='boolean')fail(400,'Choose a valid adoption option.');
    const evaluated=p!.assessment!.latest.updates;assessPractice(practice.state,await svc.model());if(p!.assessment!.latest.updates!==evaluated)await persist(practice);
    if(!b.experimentalLatest&&!recommendedPractice(p!.assessment!))fail(409,'Practice has not demonstrated an improvement. Keep practicing, or explicitly choose the latest policy as an experiment.');
    instructions.policy=structuredClone(b.experimentalLatest?practice.state.agents[0].instructions!.policy:p!.assessment!.best.policy);instructions.adoptedPractice=practice.id;
    instructions.memory=freshGoalMemory(agent.delivered);addEvent(run.state,`Adopted ${instructions.policy.updates} verified practice updates. Briefing restarted; live rewards were unchanged.`);
    run.reason=b.experimentalLatest?'Latest practice policy adopted as an experiment. The briefing will restart.':'Best tested practice policy adopted. The briefing will restart.';return persist(run);
  }
  if(op==='practice-learn'){
    const p=run.state.practice;if(!p)fail(400,'This world is not a practice session.');
    if(typeof b.batchId!=='string')fail(400,'A practice batch is required.');
    let submitted;try{submitted=validateGoalPolicy(b.policy);}catch{fail(400,'Invalid learned policy.');}
    if(p!.lastBatchId===b.batchId){if(JSON.stringify(submitted)!==JSON.stringify(instructions.policy))fail(409,'This batch was already accepted with another result.');return run;}
    if(!p!.pending||p!.pending.id!==b.batchId)fail(409,'This learning batch is no longer pending.');
    const expected=learnFromExperience(p!.pending!.policy,p!.pending!.transitions);
    if(JSON.stringify(submitted)!==JSON.stringify(expected))fail(400,'The policy does not match this server-generated experience.');
    instructions.policy=expected;p!.lastBatchId=p!.pending!.id;p!.pending=null;p!.rounds++;
    if(p!.rounds%4===0)assessPractice(run.state,await svc.model());return persist(run);
  }
  if(run.status==='running')fail(409,'Pause the world before editing or practicing.');
  if(b.revision!==run.revision)fail(409,'The world changed. Refresh and review again.');
  if(run.state.briefingAudit?.pending)fail(409,'Wait for the current briefing review to finish.');
  if(op==='practice-evaluate'){
    const p=run.state.practice;if(!p?.assessment)fail(400,'Open a current practice session.');if(p!.pending)fail(409,'Finish the pending learning batch first.');
    if(p!.assessment!.latest.updates===instructions.policy.updates)return run;
    assessPractice(run.state,await svc.model());return persist(run);
  }
  if(op==='practice-batch'){
    const p=run.state.practice;if(!p)fail(400,'This world is not a practice session.');if(p!.pending)return run;
    if(instructions.policy.updates>=99_700)fail(400,'This prototype retains up to 100,000 learning updates.');
    const model=await svc.model(),transitions:Transition[]=[],policy=structuredClone(instructions.policy);
    for(let n=0;n<256;n++){
      if(briefingStop(run.state)||run.state.turn>=PRACTICE_TURN_LIMIT){p!.delivered+=run.state.agents[0].delivered;p!.recoveries+=run.state.agents[0].recoveries;p!.completed+=run.state.agents[0].instructions!.memory.completed;p!.episodes++;
        const world=practiceWorld((run.state.seed+104729)%1_000_000_000,run.state);world.practice=p;world.ai=run.state.ai;run.state=world;}
      const samplesBefore=transitions.length;stepWorld(run.state,model,undefined,transitions);
      if(run.state.turn>=PRACTICE_TURN_LIMIT&&!briefingStop(run.state)){
        const last=transitions.at(-1);if(last&&transitions.length>samplesBefore){last.terminal=true;last.reward-=4;last.legal=Array(8).fill(false);}
        const memory=run.state.agents[0].instructions!.memory;memory.status='stuck';memory.message='Practice episode reached its turn limit.';
        if(memory.lastDecision?.turn===run.state.turn){memory.lastDecision.status='stuck';memory.lastDecision.reason+=' '+memory.message;}
        addEvent(run.state,memory.message,'system',run.state.agents[0].id,memory.lastDecision);
      }
    }
    const batch:PracticeBatch={id:crypto.randomUUID(),transitions,policy};p!.pending=batch;return persist(run);
  }
  if(development.pending||instructions.pending)fail(409,'Advance one server turn to activate pending changes first.');
  if(run.state.practice)fail(400,'Edit the source agent, then start a new practice session.');
  if(op==='practice'){
    if(!instructions.active)fail(400,'Apply and activate a briefing before practicing.');
    const now=Date.now(),assessment=createAssessment(run.state,run.state.seed,await svc.model()),world=practiceWorld((run.state.seed+7919)%1_000_000_000,run.state);
    world.practice={sourceRunId:run.id,sourceBriefingRevision:instructions.revision,sourceBuildRevision:development.buildRevision,sourcePolicyUpdates:instructions.policy.updates,sourcePolicySignature:policySignature(instructions.policy),sourceConfigVersion:run.config_version,rounds:0,episodes:0,pending:null,lastBatchId:null,delivered:0,recoveries:0,completed:0,assessment};
    const practice:Run={...run,id:crypto.randomUUID(),mode:'practice',name:'Isolated learning practice',state:world,revision:0,status:'paused',pace:1,horizon:600,reason:null,elapsed_ms:0,timed_turns:0,lease:null,lease_until:0,created_at:now,updated_at:now,last_command:null};
    await svc.insert(practice);return practice;
  }
  const audit=run.state.briefingAudit??={requests:0,pending:null,reviews:[]};
  const limits=instructionCapacity(development);
  if(op==='briefing'){
    const review=audit.reviews.find(r=>r.id===b.reviewId);if(!review||review.status!=='ready'||!review.plan)fail(400,'Review a supported briefing before applying it.');
    const text=validateBriefingText(review!.text,limits),plan=validatePlan(review!.plan,limits);
    instructions.revision++;instructions.pending={id:review!.id,revision:instructions.revision,text,plan,effectiveTurn:run.state.turn+1};
    addEvent(run.state,`Briefing ${instructions.revision} queued for turn ${run.state.turn+1}.`);return persist(run);
  }
  if(op!=='briefing-review')fail(400,'Unknown briefing command.');
  if(typeof b.requestId!=='string'||!b.requestId||b.requestId.length>100)fail(400,'A review identifier is required.');
  if(audit.reviews.length>=100)fail(400,'This prototype stores up to 100 briefing reviews per world.');
  const preset=BRIEFING_PRESETS.find(p=>p.id===b.presetId);
  if(b.presetId!==undefined&&!preset)fail(400,'Unknown briefing preset.');
  const text=validateBriefingText(preset?.text??b.text,limits);
  const old=audit.reviews.find(r=>r.id===b.requestId);if(old){if(old.text!==text||old.source!==(preset?'preset':'openai'))fail(409,'Review identifier already used.');return run;}
  if(preset){audit.reviews.push({id:b.requestId as string,text,plan:validatePlan(preset.plan,limits),unsupported:[],source:'preset',status:'ready',createdAt:Date.now()});return persist(run);}
  if(!svc.interpret)fail(503,'OpenAI interpretation is unavailable. Choose a supported preset.');
  if(audit.requests>=MAX_BRIEFING_REQUESTS)fail(400,'This world has used its 20 OpenAI briefing reviews. Presets remain available.');
  audit.requests++;audit.pending={id:b.requestId as string,text,expiresAt:Date.now()+30_000};await persist(run);
  const review:BriefingReview={id:b.requestId as string,text,plan:null,unsupported:[],source:'openai',status:'failed',createdAt:Date.now()};
  try{
    const result=await svc.interpret!(text,limits,AbortSignal.timeout(25_000)),parsed=interpretationSchema.parse(result.interpretation);
    review.model=result.model;review.inputTokens=result.inputTokens;review.outputTokens=result.outputTokens;
    review.unsupported=parsed.unsupported;
    if(parsed.plan&&parsed.unsupported.length===0){review.plan=validatePlan(parsed.plan,limits);review.status='ready';}
    else {review.status='rejected';if(!review.unsupported.length)review.unsupported=['The request did not describe a supported objective.'];}
  }catch{review.error='OpenAI could not complete this review. Try a shorter briefing or a preset.';}
  const current=await svc.read(run.id),currentAudit=current.state.briefingAudit;
  if(currentAudit?.pending?.id!==review.id)fail(409,'This review expired or was cancelled. Review again.');
  currentAudit!.pending=null;currentAudit!.reviews.push(review);return persist(current);
}
