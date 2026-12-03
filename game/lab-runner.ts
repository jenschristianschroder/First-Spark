import {advanceLabWorld,LabError,caseCount} from './simulation-lab.ts';
import type {Run,Model} from './types.ts';

export type LabRepository={read:()=>Promise<Run>;save:(run:Run,revision:number)=>Promise<boolean>;model:()=>Promise<Model>};
export type LabTick={sequence:number;done:boolean;delayMs:number};
export async function advanceLabBatch(token:string,sequence:number,repo:LabRepository,clock:()=>number=Date.now):Promise<LabTick>{
  const run=await repo.read(),lab=run.state.lab;
  if(!lab)throw new LabError('This run is not a bot simulation.');
  if(run.status!=='running'||run.lease!==token||!lab.execution)return {sequence:lab.sequence,done:true,delayMs:0};
  if(lab.sequence!==sequence)return {sequence:lab.sequence,done:false,delayMs:0};
  const execution=lab.execution,elapsed=execution.baseElapsed+Math.max(0,clock()-execution.startedAt);
  if(elapsed>=(lab.budgetSeconds??lab.config.budgetSeconds)*1000){
    const revision=run.revision;run.elapsed_ms=elapsed;run.status='paused';run.reason='Server-time budget reached. Completed trial reports and the current checkpoint are retained.';run.lease=null;run.lease_until=0;lab.execution=null;
    if(!await repo.save(run,revision)){const current=await repo.read();return {sequence:current.state.lab!.sequence,done:current.status!=='running'||current.lease!==token,delayMs:0};}
    return {sequence,done:true,delayMs:0};
  }
  const due=run.pace===0?1000:Math.floor(Math.max(0,clock()-execution.startedAt)/1000*run.pace)-(run.timed_turns-execution.baseTurns);
  if(due<=0)return {sequence,done:false,delayMs:1000};
  const revision=run.revision,model=await repo.model();
  const next=advanceLabWorld(run.state,model,Math.min(1000,due));
  run.state=next.world;run.timed_turns+=next.advanced;run.elapsed_ms=execution.baseElapsed+Math.max(0,clock()-execution.startedAt);run.state.lab!.sequence=sequence+1;
  if(next.completed){run.status='completed';run.reason=`Completed all ${caseCount(run.state.lab!)} trials. Reports are ready.`;run.lease=null;run.lease_until=0;run.state.lab!.execution=null;}
  if(!await repo.save(run,revision)){const current=await repo.read();return {sequence:current.state.lab!.sequence,done:current.status!=='running'||current.lease!==token,delayMs:0};}
  if(run.pace===0)return {sequence:sequence+1,done:next.completed,delayMs:0};
  const ahead=(run.timed_turns-execution.baseTurns)/run.pace*1000-(clock()-execution.startedAt);
  return {sequence:sequence+1,done:next.completed,delayMs:Math.max(0,Math.min(5000,5000+ahead))};
}
