import {getStore} from '../db';
import {readRun,saveRun,modelFor} from '../game/api';
import {advanceLabBatch} from '../game/lab-runner';

export async function simulationStep(id:string,owner:string,token:string,sequence:number){
  'use step';
  console.info('Bot simulation batch started',id,sequence);
  const db=getStore();
  const result=await advanceLabBatch(token,sequence,{read:()=>readRun(db,id,owner),save:(run,revision)=>saveRun(db,run,revision),model:async()=>{const run=await readRun(db,id,owner);return modelFor(db,run.model_id,owner);}});
  console.info('Bot simulation batch saved',id,result.sequence,result.done);
  return result;
}
