import {start} from 'workflow/api';
import {HookConflictError} from 'workflow/errors';
import {botSimulationWorkflow} from './bot-simulation';

export async function startSimulation(id:string,owner:string,token:string,sequence:number){
  try{return (await start(botSimulationWorkflow,[id,owner,token,sequence],{experimental_hook:{token:`spark-lab:${id}:${token}:${sequence}`}})).runId;}
  catch(error){if(HookConflictError.is(error)&&error.conflictingRunId)return error.conflictingRunId;throw error;}
}
