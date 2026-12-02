import type {SqlStore} from '../db/store.ts';
import type {Run} from './types.ts';
import {aiInput,applyAiProposal,REQUEST_RESERVATION_USD,WORLD_AI_PROMPT_VERSION,safeAiError} from './world-ai.ts';
import type {AiGenerator,AiGenerated} from './world-ai.ts';

type Repository={read:()=>Promise<Run>;save:(run:Run,expected:number)=>Promise<boolean>};
const money=(n:number)=>Math.round(n*1_000_000)/1_000_000;

export async function evaluateWorldAI(db:SqlStore,run:Run,generate:AiGenerator|undefined,repo:Repository,elapsed:()=>number):Promise<boolean> {
  const ai=run.state.ai!,config=ai.config;
  async function pause(reason:string){const revision=run.revision;run.status='paused';run.reason=reason;run.lease=null;run.lease_until=0;run.elapsed_ms=elapsed();await repo.save(run,revision);return false;}
  if(ai.pending) {
    await db.prepare('UPDATE world_ai_events SET status=$1, explanation=$2, completed_at=$3 WHERE id=$4 AND owner_id=$5 AND status=$6').bind('failed','Execution interrupted; provider outcome is unknown.',Date.now(),ai.pending,run.owner_id,'pending').run();
    ai.pending=null;ai.nextTurn=run.state.turn+config.interval;
    return pause('The previous OpenAI request was interrupted. Its budget reservation is retained. Resume for the next scheduled evaluation.');
  }
  if(!generate)return pause('OpenAI world generation is not configured.');
  if(ai.requests>=config.maxRequests)return pause('World AI request limit reached. Increase the limit or turn world AI off before resuming.');
  if(money(ai.chargedUsd+REQUEST_RESERVATION_USD)>config.budgetUsd)return pause('World AI spending allowance reached. Adjust the allowance before resuming.');

  const id=crypto.randomUUID(),began=Date.now(),input=aiInput(run.id,run.revision,run.config_version,run.state),token=run.lease;
  await db.prepare('INSERT INTO world_ai_events (id,run_id,owner_id,turn,config_version,revision,model,prompt_version,status,request,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)').bind(id,run.id,run.owner_id,input.effectiveTurn,run.config_version,run.revision,config.model,WORLD_AI_PROMPT_VERSION,'pending',JSON.stringify(input),began).run();
  const revision=run.revision;
  ai.requests++;ai.chargedUsd=money(ai.chargedUsd+REQUEST_RESERVATION_USD);ai.pending=id;
  let result:AiGenerated|undefined;
  async function discard(){await db.prepare('UPDATE world_ai_events SET status=$1, explanation=$2, proposal=$3, metrics=$4, completed_at=$5 WHERE id=$6').bind('discarded','Run or configuration changed before the proposal could be committed.',result?JSON.stringify(result.proposal):null,result?JSON.stringify({...result,proposal:undefined,elapsedMs:Date.now()-began}):null,Date.now(),id).run();return false;}
  if(!await repo.save(run,revision))return discard();
  const reservedRevision=run.revision,current=await repo.read();
  if(current.revision!==reservedRevision||current.status!=='running'||current.lease!==token)return discard();

  let status='failed',explanation='OpenAI generation failed. No world changes were applied.';
  try {
    result=await generate(input,AbortSignal.timeout(config.timeoutSeconds*1000));
    if(result.provider!=='openai'||result.model!==config.model)throw new Error('Unexpected AI provider or model.');
    try {
      const checked=applyAiProposal(run.state,result.proposal,id,input.effectiveTurn);
      run.state=checked.world;status=checked.proposal.operations.length?'applied':'no_change';explanation=checked.proposal.explanation;
    } catch { explanation='OpenAI proposal rejected by world rules. No changes were applied.'; }
  } catch(error) { explanation=safeAiError(error); }

  const latest=await repo.read();
  if(latest.revision!==reservedRevision||latest.status!=='running'||latest.lease!==token||latest.config_version!==input.configVersion)return discard();
  const next=run.state.ai!,cost=result?.costUsd??null;
  next.chargedUsd=money(next.chargedUsd-REQUEST_RESERVATION_USD+(cost??REQUEST_RESERVATION_USD));
  next.pending=null;next.nextTurn=input.effectiveTurn+config.interval;
  next.last={id,turn:input.effectiveTurn,status,explanation,model:config.model,costUsd:cost,elapsedMs:Date.now()-began};
  run.elapsed_ms=elapsed();
  if(status==='failed'){run.status='paused';run.reason=explanation;run.lease=null;run.lease_until=0;}
  const metrics={provider:result?.provider??'openai',transport:result?.transport??null,inputTokens:result?.inputTokens??null,outputTokens:result?.outputTokens??null,costUsd:cost,reservedUsd:REQUEST_RESERVATION_USD,generationId:result?.generationId??null,elapsedMs:Date.now()-began};
  // Commit the world and the audit outcome together, only if this lease still owns the revision.
  const committed=await db.prepare(`WITH saved AS (
    UPDATE runs SET state=$1,revision=revision+1,status=$2,reason=$3,lease=$4,lease_until=$5,elapsed_ms=$6,updated_at=$7
    WHERE id=$8 AND owner_id=$9 AND revision=$10 AND lease=$11 RETURNING id
  ) UPDATE world_ai_events SET status=$12,proposal=$13,explanation=$14,metrics=$15,completed_at=$7 WHERE id=$16 AND EXISTS (SELECT 1 FROM saved)`)
    .bind(JSON.stringify(run.state),run.status,run.reason,run.lease,run.lease_until,run.elapsed_ms,Date.now(),run.id,run.owner_id,reservedRevision,token,status,result?JSON.stringify(result.proposal):null,explanation,JSON.stringify(metrics),id).run();
  if(!committed.changes)return discard();
  return status!=='failed';
}
