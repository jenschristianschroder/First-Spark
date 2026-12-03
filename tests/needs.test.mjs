import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment,stepWorld} from '../game/engine.ts';
import {createLabWorld,validateLabConfig,advanceLabWorld,finishLabCase,labDigest} from '../game/simulation-lab.ts';
import {conservation,stock,economyAction,economyEffects} from '../game/economy.ts';
import {chooseNeedsAction,needsContext,needsLegal,needsEffects,TECHNIQUE_LIMIT} from '../game/needs.ts';
import {researchBalance,pointTotal,assignedPoints} from '../game/development.ts';
import {createModel} from '../public/policy.mjs';
import {labViewState} from '../game/lab-view.ts';
import {fixture} from './support.mjs';

const model=createModel(12);
const config=(extra={})=>validateLabConfig({mode:'needs',development:'adaptive',seeds:[42],population:10,profiles:['mixed'],horizon:6000,pace:0,scenario:'balanced',world:{hazardCost:10,regeneration:60},includeSpark:false,toolsEnabled:true,projectEnabled:true,budgetSeconds:600,...extra});
const source=()=>({runId:'untrained-source',revision:0,agent:enableDevelopment(createWorld()).agents[0]});
const world=extra=>createLabWorld(config(extra),source());
function give(w,s){for(const k of Object.keys(s)){w.economy.stock[k]+=s[k];w.economy.initial[k]+=s[k];}}
function advance(w,turns){for(let i=0;i<turns;i++)stepWorld(w,model);return w;}
function invariants(w){assert.deepEqual(conservation(w),stock());assert.equal(w.invalidActions,0);for(const a of w.agents){const n=a.economy.needs;assert.ok(n.condition>=0&&n.condition<=100);assert.ok(n.history.length<=24);assert.equal(a.cargo,Object.values(a.economy.inventory).reduce((n,v)=>n+v,0));assert.ok(researchBalance(a.development)>=0);assert.equal(a.development.researchSpent,n.stats.researchSpent+a.economy.activity.respecResearch);assert.ok(assignedPoints(a.development.pending?.allocation||a.development.allocation)<=pointTotal(a.development));}}

test('needs worlds start with empty outcome memory and cannot silently replace Spark',()=>{
  const s=source(),before=JSON.stringify(s),w=createLabWorld(config(),s);
  assert.equal(w.lab.version,'spark-lab-v3');assert.equal(w.economy.version,'spark-economy-v3');
  for(const a of w.agents){assert.equal(a.economy.controller,'needs-bot');assert.equal(a.instructions.policy.updates,0);assert.equal(a.economy.needs.history.length,0);assert.ok(Object.values(a.economy.needs.memory).every(m=>m.attempts===0&&m.value===0));}
  advance(w,300);assert.equal(JSON.stringify(s),before);assert.ok(w.agents.some(a=>a.economy.needs.stats.decisions>0));
  assert.throws(()=>config({includeSpark:true}),/Spark/);assert.throws(()=>config({seeds:Array.from({length:13},(_,i)=>i)}),/12 trials/);assert.throws(()=>config({population:100,horizon:31536000}),/million/);
});

test('maintenance consumes actual fiber, restores condition, and cannot be repeated at full health',()=>{
  const w=world({population:1}),a=w.agents[0],n=a.economy.needs;n.condition=40;give(w,{fiber:2});
  const research=researchBalance(a.development),points=pointTotal(a.development);economyAction(w,a,12,()=>{});
  assert.equal(n.condition,80);assert.equal(w.economy.stock.fiber,0);assert.equal(n.stats.repairs,1);assert.equal(n.stats.maintenance.fiber,2);assert.deepEqual(conservation(w),stock());
  economyAction(w,a,12,()=>{});assert.equal(n.stats.repairs,1);assert.equal(researchBalance(a.development),research);assert.equal(pointTotal(a.development),points);
});

test('material experiments enforce costs, emergency reserves, effect caps and contended stock',()=>{
  const w=world(),[a,b]=w.agents;for(const x of [a,b])x.development.grants.push({id:'test',turn:0,label:'Test research',points:0,research:100});give(w,{fiber:22,alloy:1});
  const before=needsEffects(a);economyAction(w,a,13,()=>{});economyAction(w,b,13,()=>{});
  assert.equal(a.economy.needs.stats.experiments,1);assert.equal(b.economy.needs.stats.experiments,0);assert.equal(w.economy.stock.fiber,20);assert.equal(a.development.researchSpent,4);assert.ok(needsEffects(a).wear<before.wear);assert.deepEqual(conservation(w),stock());
  give(w,{fiber:30,alloy:20});for(let i=0;i<12;i++)economyAction(w,a,13,()=>{});
  assert.deepEqual(a.economy.needs.techniques,{insulation:TECHNIQUE_LIMIT,transport:TECHNIQUE_LIMIT});assert.equal(a.economy.needs.stats.experiments,8);assert.equal(a.development.researchSpent,32);assert.ok(needsEffects(a).effort<before.effort);assert.equal(needsLegal(w,a)[1],false);assert.deepEqual(conservation(w),stock());
});

test('motivation changes with needs, sufficient reserves permit rest, and an emergency interrupts work',()=>{
  const w=world({population:1,projectEnabled:false,toolsEnabled:false}),a=w.agents[0],n=a.economy.needs;n.techniques={insulation:4,transport:4};give(w,{fiber:4});
  assert.equal(chooseNeedsAction(w,a,needsContext(w)),7);assert.equal(n.episode.choice.plan,'settle');
  w.economy.stock.fiber=0;chooseNeedsAction(w,a,needsContext(w));assert.equal(n.episode.choice.plan,'fiber');
  a.energy=5;assert.equal(chooseNeedsAction(w,a,needsContext(w)),6);assert.equal(n.episode.choice.goal,'survival');assert.ok(n.history.some(h=>h.outcome.includes('Interrupted')));
});

test('a penniless depleted world has a recoverable safety path without free points or research farming',()=>{
  const w=world({population:1,projectEnabled:false,toolsEnabled:false}),a=w.agents[0],n=a.economy.needs;
  for(const r of w.resources){w.economy.initial[r.typeId]-=r.stock;r.stock=0;}w.nextRegeneration=10000;w.economy.renewal.nextTurn=10000;n.condition=0;a.energy=2;
  advance(w,1200);assert.ok(n.condition>=39);assert.equal(pointTotal(a.development),20);assert.equal(researchBalance(a.development),3);assert.equal(n.stats.experiments,0);invariants(w);
});

test('memory survives serialized checkpoints and replay is independent of batch size',()=>{
  const c=config({seeds:[42,43],horizon:1200}),s=source();let a=createLabWorld(c,s),b=structuredClone(a),done=false;
  while(!done){const next=advanceLabWorld(a,model,17);a=next.world;done=next.completed;}
  done=false;while(!done){const next=advanceLabWorld(JSON.parse(JSON.stringify(b)),model,173);b=next.world;done=next.completed;}
  assert.equal(labDigest(a),labDigest(b));assert.deepEqual(a.lab.results,b.lab.results);assert.equal(a.lab.results.length,2);assert.ok(a.lab.results[0].needs.decisions>0);invariants(a);
});

test('one, ten and a hundred participants preserve materials and bounded memory under scarcity',()=>{
  for(const population of [1,10,100]){
    const w=world({population,scenario:'scarce',world:{hazardCost:10,regeneration:120}});
    for(let block=0;block<15;block++){advance(w,1000);invariants(w);}
    const r=finishLabCase(w);assert.ok(r.delivered>0);assert.ok(r.needs.repairs>0);if(population<100)assert.ok(r.needs.experiments>0);else assert.ok(r.needs.shortageWaitFraction>0);assert.ok(r.needs.meanCondition>40);assert.ok(r.needs.decisions>0);assert.deepEqual(r.lifetime.accounting.residual,stock());
    assert.equal(r.needs.agents.length,population);assert.equal(r.needs.researchSpent,r.needs.experiments*4);
    if(population===100){w.lab.results=Array.from({length:12},(_,index)=>({...r,index}));assert.ok(JSON.stringify(w.lab.results).length<3_000_000,'Export evidence exceeds its response budget');const before=JSON.stringify(w),v=labViewState(w);assert.ok(JSON.stringify(v).length<2_000_000,'Viewer exceeds its response budget');assert.equal(v.lab.results[0].needs.detail,'summary');assert.deepEqual(v.lab.results[0].needs.agents,[]);assert.ok(w.lab.results[0].needs.agents.length===100);assert.equal(JSON.stringify(w),before);}
  }
});

test('the private API persists needs configuration, exports decision evidence and replays its version',async()=>{
  const f=await fixture({startExperiment:async()=> 'test'});try{
    const made=await f.request('/experiments',{config:config({horizon:100}),requestId:crypto.randomUUID()});assert.equal(made.status,201);const run=made.data;
    assert.equal(run.state.lab.version,'spark-lab-v3');assert.match(run.name,/survive and prosper/);
    const path='/runs/'+encodeURIComponent(run.id),report=(await f.request(path+'/lab-report')).data;
    assert.equal(report.labVersion,'spark-lab-v3');assert.match(report.participants,/outcome memory/);
    assert.equal((await f.request('/experiments',{config:{...config(),includeSpark:true},requestId:crypto.randomUUID()})).status,400);
    assert.equal((await f.request(path,undefined,'player')).status,404);
    const replay=await f.request(path+'/lab-replay',{index:0,requestId:crypto.randomUUID()});assert.equal(replay.status,201);assert.equal(replay.data.state.lab.config.mode,'needs');
  }finally{await f.DB.close();}
});
