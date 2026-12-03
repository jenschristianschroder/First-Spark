import {LabError,advanceLabWorld,caseCount} from './simulation-lab.ts';
import type {Run} from './types.ts';
import type {LabRepository} from './lab-runner.ts';

export type LabLaunch=(id:string,owner:string,token:string,sequence:number)=>Promise<string>;
export async function controlLab(run:Run,body:Record<string,unknown>,repo:LabRepository,launch?:LabLaunch):Promise<Run>{
  const lab=run.state.lab!;
  if(typeof body.requestId!=='string'||!body.requestId.trim()||body.requestId.length>100)throw new LabError('A command identifier is required.');
  if(run.last_command===body.requestId)return run;
  if(body.revision!==run.revision&&!['pause','stop'].includes(String(body.operation)))throw new LabError('The simulation changed. Refresh and try again.',409);
  const revision=run.revision;
  if(body.operation==='pause'||body.operation==='stop'){
    if(lab.execution)run.elapsed_ms=lab.execution.baseElapsed+Math.max(0,Date.now()-lab.execution.startedAt);
    run.status=body.operation==='stop'?'stopped':'paused';run.reason=body.operation==='stop'?'Stopped by you.':'Paused by you.';run.lease=null;run.lease_until=0;lab.execution=null;
  }else if(body.operation==='extend-budget'){
    if(run.status==='running')throw new LabError('Pause before extending the server-time budget.',409);
    if(lab.results.length===caseCount(lab))throw new LabError('This series is complete.');
    const budget=lab.budgetSeconds??lab.config.budgetSeconds;
    if(budget+600>86400)throw new LabError('A series is limited to 24 cumulative hours of server time.');
    lab.budgetSeconds=budget+600;run.reason='Added 10 minutes of server time. Resume from the saved checkpoint.';
  }else if(body.operation==='start'){
    if(run.status==='running')return run;
    if(lab.results.length===caseCount(lab))throw new LabError('This series is complete. Replay a trial or create another series.');
    if(!launch)throw new LabError('Durable simulation execution is not configured.',503);
    if(run.elapsed_ms>=(lab.budgetSeconds??lab.config.budgetSeconds)*1000)throw new LabError('This series has reached its server-time budget. Add server time to resume this checkpoint, or create another series.');
    run.status='running';run.reason=null;run.pace=lab.config.pace;run.lease=crypto.randomUUID();
    run.lease_until=Date.now()+(lab.budgetSeconds??lab.config.budgetSeconds)*1000-run.elapsed_ms+30_000;
    lab.execution={startedAt:Date.now(),baseElapsed:run.elapsed_ms,baseTurns:run.timed_turns,workflowId:null};
  }else if(body.operation==='step'){
    if(run.status==='running')throw new LabError('Pause before stepping.',409);
    if(lab.results.length===caseCount(lab))throw new LabError('This series is complete.');
    const next=advanceLabWorld(run.state,await repo.model(),1);run.state=next.world;run.state.lab!.sequence++;
    run.status=next.completed?'completed':'paused';run.reason=next.completed?'All trial reports are ready.':'Advanced one server turn.';
  }else throw new LabError('Use Start, Pause, Step or Stop for a bot simulation. Create another series to change its frozen settings.');
  run.last_command=body.requestId;
  if(!await repo.save(run,revision))throw new LabError('Another command changed this simulation. Refresh and try again.',409);
  if(run.status==='running'&&run.lease){
    const token=run.lease;
    try{
      const workflowId=await launch!(run.id,run.owner_id,token,run.state.lab!.sequence),latest=await repo.read();
      if(latest.lease===token&&latest.state.lab!.execution){latest.state.lab!.execution.workflowId=workflowId;await repo.save(latest,latest.revision);}return latest;
    }catch{
      const latest=await repo.read();if(latest.lease===token){latest.status='paused';latest.reason='The durable job could not be started. Your checkpoint is saved; try Start again.';latest.lease=null;latest.lease_until=0;latest.state.lab!.execution=null;latest.last_command=null;await repo.save(latest,latest.revision);}
      throw new LabError('The durable job could not be started. Your checkpoint is saved; try Start again.',503);
    }
  }
  return run;
}
