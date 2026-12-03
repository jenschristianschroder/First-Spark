import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment,stepWorld,legalActions} from '../game/engine.ts';
import {createModel} from '../public/policy.mjs';
import {createLabWorld,validateLabConfig,advanceLabWorld,finishLabCase,labDigest} from '../game/simulation-lab.ts';
import {conservation,economyAction,economyRest,economyRegenerate,stock} from '../game/economy.ts';
import {describeWorld} from '../game/visuals.ts';
import {advanceLabBatch} from '../game/lab-runner.ts';
import {readRun,saveRun,modelFor} from '../game/api.ts';
import {fixture} from './support.mjs';

const model=createModel(12);
const config=(extra={})=>validateLabConfig({seeds:[42],population:10,profiles:['mixed'],horizon:600,pace:100,scenario:'balanced',world:{hazardCost:10,regeneration:60},includeSpark:false,toolsEnabled:true,projectEnabled:true,budgetSeconds:300,...extra});
const source=()=>({runId:'fixture-source',revision:2,agent:enableDevelopment(createWorld()).agents[0]});
const world=extra=>createLabWorld(config(extra),source());
const req=()=>crypto.randomUUID();
const path=r=>'/runs/'+encodeURIComponent(r.id);
const command=(f,r,operation)=>f.request(path(r)+'/control',{operation,revision:r.revision,requestId:req()});
const repo=(f,id)=>({read:()=>readRun(f.DB,id,'owner'),save:(r,v)=>saveRun(f.DB,r,v),model:async()=>modelFor(f.DB,(await readRun(f.DB,id,'owner')).model_id,'owner')});

test('bot economy conserves typed inputs across contention, processing, construction, tools and upkeep',()=>{
  for(const population of [1,10,100]){
    const w=world({population});let previousOre=w.economy.initial.ore;
    for(let turn=0;turn<600;turn++){
      stepWorld(w,model);assert.deepEqual(conservation(w),stock());
      const ore=w.resources.filter(r=>r.typeId==='ore').reduce((n,r)=>n+r.stock,0);assert.ok(ore<=previousOre);previousOre=ore;
      for(const a of w.agents){assert.equal(a.cargo,Object.values(a.economy.inventory).reduce((n,v)=>n+v,0));assert.ok(a.cargo>=0);}
    }
    assert.ok(w.economy.project.completedAt!==null,`station built with ${population}`);
    assert.ok(w.economy.project.maintenancePaid>0);assert.ok(w.economy.produced.alloy>0);
    assert.equal(economyRest(w,{x:w.economy.project.x,y:w.economy.project.y}),10);
    const r=finishLabCase(w);assert.ok(r.delivered>0);assert.ok(r.tools>0);assert.equal(r.turns,600);
  }
});
test('finite ore remains depleted while fiber regenerates; inspection states the difference',()=>{
  const w=world(),fiber=w.resources.find(r=>r.typeId==='fiber'),ore=w.resources.find(r=>r.typeId==='ore');fiber.stock=0;ore.stock=0;
  economyRegenerate(w);assert.equal(fiber.stock,1);assert.equal(ore.stock,0);
  const v=describeWorld(w).find(v=>v.id===ore.id);assert.equal(v.resource.renewable,false);assert.equal(v.resource.nextRegeneration,null);assert.ok(v.properties.some(p=>p.value==='Does not replenish'));
});
test('contending production actions cannot overspend shared materials or repeat project rewards',()=>{
  const w=world();w.economy.stock={fiber:1,ore:2,alloy:0};const [a,b]=w.agents;
  economyAction(w,a,8,()=>{});economyAction(w,b,8,()=>{});
  assert.deepEqual(w.economy.stock,{fiber:0,ore:0,alloy:1});assert.equal(a.economy.processed,1);assert.equal(b.economy.processed,0);
  const p=w.economy.project;p.materials={fiber:8,ore:0,alloy:4};p.work=11;a.x=p.x;a.y=p.y;b.x=p.x;b.y=p.y;
  economyAction(w,a,11,()=>{});economyAction(w,b,11,()=>{});assert.equal(p.work,12);assert.equal(a.development.grants.filter(g=>g.id==='field-station').length,1);assert.equal(b.development.grants.filter(g=>g.id==='field-station').length,0);
});
test('reference bots never replace Spark’s frozen policy and test progression cannot modify its source',()=>{
  const s=source(),before=JSON.stringify(s),w=createLabWorld(config({includeSpark:true}),s);
  assert.equal(w.agents[0].economy.controller,'player-policy');assert.equal(w.agents[1].economy.controller,'reference-bot');
  for(let i=0;i<120;i++)stepWorld(w,model);
  assert.equal(w.agents[0].delivered,0);assert.equal(w.agents[0].lastAction,null);assert.equal(w.agents[0].instructions.policy.updates,0);
  assert.equal(JSON.stringify(s),before);assert.ok(w.agents.slice(1).some(a=>a.delivered>0));
  assert.equal(w.agents[0].development.scope,'sandbox');assert.ok(legalActions(w,w.agents[0]).length===12);
});
test('seeded replay and different batch sizes produce identical worlds and reports',()=>{
  const a=world({seeds:[10,11],profiles:['power','stamina'],horizon:300}),b=structuredClone(a);
  let x=a,y=b,doneX=false,doneY=false;
  while(!doneX){const next=advanceLabWorld(x,model,1);x=next.world;doneX=next.completed;}
  while(!doneY){const next=advanceLabWorld(y,model,47);y=next.world;doneY=next.completed;}
  assert.equal(labDigest(x),labDigest(y));assert.deepEqual(x.lab.results,y.lab.results);assert.equal(x.lab.results.length,4);
  const original=x.lab.results[1],replay=createLabWorld(config({seeds:[original.seed],profiles:[original.profile],horizon:300}),source());
  for(let i=0;i<300;i++)stepWorld(replay,model);assert.equal(labDigest(replay),original.digest);
});
test('experiment input budgets and profile definitions are bounded',()=>{
  assert.throws(()=>config({seeds:[1,1]}));assert.throws(()=>config({profiles:['invented']}));assert.throws(()=>config({includeSpark:'yes'}));
  assert.throws(()=>config({population:100,seeds:Array.from({length:20},(_,i)=>i),profiles:['power','stamina','balanced','resilience'],horizon:21600}));
});
test('private bot API requires verified admin ownership, freezes settings, and preserves the player world',async()=>{
  const f=await fixture({startExperiment:async()=> 'workflow-test'});try{
    assert.equal((await f.request('/experiments',undefined,null)).status,401);
    assert.equal((await f.request('/experiments',{config:config(),requestId:req()},'player')).status,403);
    const boot=(await f.request('/bootstrap')).data,home=(await f.request('/runs/'+encodeURIComponent(boot.profile.homeRunId))).data,before=JSON.stringify(home.state),id=req();
    const made=await f.request('/experiments',{config:config({horizon:100}),requestId:id});assert.equal(made.status,201);const r=made.data;
    assert.equal((await f.request('/experiments',{config:config({horizon:100}),requestId:id})).data.id,r.id);
    assert.equal((await f.request('/experiments',{config:config({horizon:200}),requestId:id})).status,409);
    assert.equal((await f.request(path(r),undefined,'player')).status,404);
    assert.equal((await f.request(path(r)+'/build',{revision:0})).status,400);
    assert.equal((await f.request(path(r)+'/briefing-review',{text:'Collect fiber'})).status,400);
    assert.equal((await f.request('/runs',{mode:'admin',sourceRunId:r.id})).status,400);
    assert.equal((await f.request('/experiments',{config:config(),requestId:req()},'owner',{origin:'https://evil.test'})).status,403);
    const started=await command(f,r,'start');assert.equal(started.status,200);assert.equal(started.data.status,'running');
    const running=await readRun(f.DB,r.id,'owner'),repository=repo(f,r.id);const now=running.state.lab.execution.startedAt+2000;
    const tick=await advanceLabBatch(running.lease,0,repository,()=>now);assert.equal(tick.done,true);
    const done=(await f.request(path(r))).data;assert.equal(done.status,'completed');assert.equal(done.state.lab.results.length,1);assert.equal(done.timed_turns,100);
    assert.equal(JSON.stringify((await f.request('/runs/'+encodeURIComponent(home.id))).data.state),before);
    const report=(await f.request(path(r)+'/lab-report')).data;assert.equal(report.worldAI,'disabled');assert.equal(report.results.length,1);
    const replay=await f.request(path(r)+'/lab-replay',{index:0,requestId:req()});assert.equal(replay.status,201);assert.equal(replay.data.state.turn,0);assert.deepEqual(replay.data.state.lab.config.seeds,[42]);
  }finally{await f.DB.close();}
});
test('durable batch retry, pause, stale tokens and budget expiry preserve exactly-once checkpoints',async()=>{
  const f=await fixture({startExperiment:async()=> 'workflow-test'});try{
    const r=(await f.request('/experiments',{config:config({horizon:1200}),requestId:req()})).data;
    await command(f,r,'start');let running=await readRun(f.DB,r.id,'owner'),token=running.lease,repository=repo(f,r.id),now=running.state.lab.execution.startedAt+11000;
    const first=await advanceLabBatch(token,0,repository,()=>now);assert.equal(first.sequence,1);
    const saved=await repository.read(),digest=labDigest(saved.state),turn=saved.state.turn;
    await advanceLabBatch(token,0,repository,()=>now+100);assert.equal((await repository.read()).state.turn,turn);assert.equal(labDigest((await repository.read()).state),digest);
    await command(f,saved,'pause');assert.equal((await advanceLabBatch(token,1,repository,()=>now)).done,true);assert.equal((await repository.read()).state.turn,turn);
    const resumed=(await command(f,await repository.read(),'start')).data;running=await repository.read();assert.notEqual(running.lease,token);
    assert.equal((await advanceLabBatch(token,1,repository,()=>now)).done,true);
    const expired=running.state.lab.execution.startedAt+running.state.lab.config.budgetSeconds*1000+1;
    await advanceLabBatch(running.lease,1,repository,()=>expired);const end=await repository.read();assert.equal(end.status,'paused');assert.equal(end.state.turn,turn);assert.match(end.reason,/budget/);
    assert.equal((await command(f,end,'start')).status,400);
  }finally{await f.DB.close();}
});
test('pause wins when a durable batch is already computing from an older revision',async()=>{
  const f=await fixture({startExperiment:async()=> 'workflow-test'});try{
    const r=(await f.request('/experiments',{config:config({horizon:1200}),requestId:req()})).data;await command(f,r,'start');
    const repository=repo(f,r.id),running=await repository.read();let release;const held=new Promise(resolve=>release=resolve);let entered;const enteredModel=new Promise(resolve=>entered=resolve);
    const job=advanceLabBatch(running.lease,0,{...repository,model:async()=>{entered();await held;return repository.model();}},()=>running.state.lab.execution.startedAt+10000);
    await enteredModel;assert.equal((await command(f,running,'pause')).status,200);release();assert.equal((await job).done,true);
    const paused=await repository.read();assert.equal(paused.state.turn,0);assert.equal(paused.timed_turns,0);assert.equal(paused.state.lab.results.length,0);assert.deepEqual(conservation(paused.state),stock());
  }finally{await f.DB.close();}
});
