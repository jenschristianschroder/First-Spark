import {sleep} from 'workflow';
import {start} from 'workflow/api';
import {HookConflictError} from 'workflow/errors';
import {simulationStep} from './simulation-step';

export async function botSimulationWorkflow(id:string,owner:string,token:string,initialSequence:number){
  'use workflow';
  let sequence=initialSequence;
  console.info('Bot simulation segment started',id,sequence);
  // Bound workflow history. Database checkpoints, not workflow history, own game state.
  for(let batch=0;batch<100;batch++){
    const result=await simulationStep(id,owner,token,sequence);
    if(result.done)return;
    sequence=result.sequence;
    if(result.delayMs>0)await sleep(`${result.delayMs}ms`);
  }
  try{await start(botSimulationWorkflow,[id,owner,token,sequence],{experimental_hook:{token:`spark-lab:${id}:${token}:${sequence}`}});}
  catch(error){if(!HookConflictError.is(error))throw error;}
  console.info('Bot simulation continued from checkpoint',id,sequence);
}
