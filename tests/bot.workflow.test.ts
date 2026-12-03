import {describe,it,expect,afterAll} from 'vitest';
import {registerHooks} from 'node:module';
import {getRun} from 'workflow/api';
import {waitForSleep} from '@workflow/vitest';
import {fixture} from './support.mjs';
import {startSimulation} from '../workflows/start-simulation';

// The SDK loads compiled step bundles with native import(), so intercept only
// their external pool adapter. The compiled workflow and all game/SQL logic run.
const adapter=`export const types={builtins:{INT8:20},setTypeParser(){}};
export class Pool { on(){} query(sql,values){return globalThis.__firstSparkWorkflowStore.query(sql,values);} }`;
const hooks=registerHooks({resolve(specifier,context,next){
  if(context.parentURL?.includes('.workflow-vitest/')&&specifier==='pg')return {url:'data:text/javascript,'+encodeURIComponent(adapter),shortCircuit:true};
  if(context.parentURL?.includes('.workflow-vitest/')&&specifier==='@vercel/functions')return {url:'data:text/javascript,export function attachDatabasePool(){}',shortCircuit:true};
  return next(specifier,context);
}});
afterAll(()=>hooks.deregister());

const config={seeds:[42],population:10,profiles:['mixed'],horizon:100,pace:100,scenario:'balanced',world:{hazardCost:10,regeneration:60},includeSpark:false,toolsEnabled:true,projectEnabled:true,budgetSeconds:60};
const path=(r:any)=>'/runs/'+encodeURIComponent(r.id);
const command=(f:any,r:any,operation:string)=>f.request(path(r)+'/control',{operation,revision:r.revision,requestId:crypto.randomUUID()});

describe('durable bot simulation orchestration',()=>{
  it('starts once and completes through compiled workflow steps without browser polling',async()=>{
    const prior=process.env.DATABASE_URL;process.env.DATABASE_URL='postgres://workflow-fixture';
    const f=await fixture({startExperiment:startSimulation});(globalThis as any).__firstSparkWorkflowStore=f.DB;
    try{
      const created=await f.request('/experiments',{config:{...config,mode:'needs',development:'adaptive',pace:0,horizon:1100},requestId:crypto.randomUUID()});expect(created.status).toBe(201);
      const begun=await command(f,created.data,'start');expect(begun.status).toBe(200);
      const row=await f.DB.prepare('SELECT lease,state FROM runs WHERE id=$1').bind(created.data.id).first<any>();
      const state=JSON.parse(row!.state),job=state.lab.execution.workflowId;
      expect(await startSimulation(created.data.id,'owner',row!.lease,0)).toBe(job);
      await getRun(job).returnValue;
      const finished=(await f.request(path(created.data))).data;expect(finished.status).toBe('completed');expect(finished.state.turn).toBe(1100);expect(finished.state.lab.results).toHaveLength(1);expect(finished.timed_turns).toBe(1100);expect(finished.state.lab.version).toBe('spark-lab-v3');expect(finished.state.lab.results[0].needs.decisions).toBeGreaterThan(0);const report=(await f.request(path(created.data)+'/lab-report')).data;expect(report.results[0].needs.agents).toHaveLength(10);
    }finally{await (f.DB as typeof f.DB & {close:()=>Promise<void>}).close();delete (globalThis as any).__firstSparkWorkflowStore;if(prior===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=prior;}
  });
  it('pause invalidates a sleeping workflow and a new start resumes the saved checkpoint',async()=>{
    const prior=process.env.DATABASE_URL;process.env.DATABASE_URL='postgres://workflow-fixture';
    const f=await fixture({startExperiment:startSimulation});(globalThis as any).__firstSparkWorkflowStore=f.DB;
    try{
      const r=(await f.request('/experiments',{config,requestId:crypto.randomUUID()})).data;
      const start=await command(f,r,'start');expect(start.status).toBe(200);
      const job=start.data.state.lab.execution.workflowId,workflow=getRun(job),sleepId=await waitForSleep(workflow);
      const paused=await command(f,r,'pause');expect(paused.status).toBe(200);const turn=paused.data.state.turn;
      await workflow.wakeUp({correlationIds:[sleepId]});await workflow.returnValue;
      expect((await f.request(path(r))).data.state.turn).toBe(turn);
      const resumed=await command(f,paused.data,'start');expect(resumed.status).toBe(200);const resumedJob=resumed.data.state.lab.execution.workflowId;expect(resumedJob).not.toBe(job);
      await getRun(resumedJob).returnValue;expect((await f.request(path(r))).data.status).toBe('completed');
    }finally{await (f.DB as typeof f.DB & {close:()=>Promise<void>}).close();delete (globalThis as any).__firstSparkWorkflowStore;if(prior===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=prior;}
  });
});
