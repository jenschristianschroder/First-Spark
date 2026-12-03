import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment,stepWorld,agentEffects,RULES_VERSION} from '../game/engine.ts';
import {createModel} from '../public/policy.mjs';
import {CATALOG_VERSION,createDevelopment,emptyAllocation,effects,validateAllocation,quoteBuild,queueBuild,pointTotal,researchBalance,assignedPoints} from '../game/development.ts';
import {awardLifetimeProgress} from '../game/lifetime-progression.ts';
import {fixture} from './support.mjs';

const world=()=>enableDevelopment(createWorld(),'player');
const path=r=>'/runs/'+encodeURIComponent(r.id);
const home=async f=>{const b=(await f.request('/bootstrap')).data;return (await f.request('/runs/'+encodeURIComponent(b.profile.homeRunId))).data;};
const step=async(f,r)=>{const out=await f.request(path(r)+'/control',{operation:'step',revision:r.revision,requestId:crypto.randomUUID()});assert.equal(out.status,200);return out.data;};
const submit=(f,r,allocation,cost=0,id=crypto.randomUUID())=>f.request(path(r)+'/build',{revision:r.revision,allocation,catalogVersion:CATALOG_VERSION,quotedCost:cost,requestId:id});
const close=async f=>{await Promise.all(f.jobs);await f.DB.close();};

// Synthetic engine interventions exercise accounting; public APIs never accept action labels or grants.
test('point conservation, locked leaves, caps, malformed values, and unknown properties',()=>{
  const d=createDevelopment('player');assert.equal(pointTotal(d),20);assert.equal(researchBalance(d),0);
  for(const value of [null,[],{power:1},{carrying:-1},{reserve:1.5},{reserve:11},{efficiency:1},{carrying:10,reserve:10,tolerance:1}])assert.throws(()=>validateAllocation(value,d));
  const a=validateAllocation({carrying:7,reserve:8,tolerance:5},d);assert.equal(assignedPoints(a),20);assert.equal(effects(a).capacity,10);assert.equal(effects(a).maxEnergy,180);
  assert.equal(quoteBuild(d,a,0,0,0).cost,0);d.allocation=a;
  assert.equal(quoteBuild(d,a,0,0,0).changed,false);assert.throws(()=>quoteBuild(d,emptyAllocation(),0,0,0),/research/);
});
test('every supported leaf changes real outcomes; build activation cannot heal or erase recovery',()=>{
  const w=world(),a=w.agents[0],d=a.development,m=createModel(7);d.grants.push({id:'fixture',turn:0,label:'Synthetic test',points:20,research:100});d.unlocked.push('efficiency','recovery');
  const allocation={...emptyAllocation(),carrying:2,reserve:4,efficiency:6,tolerance:3,recovery:5};a.energy=60;a.cargo=2;a.recovery=3;
  queueBuild(d,quoteBuild(d,allocation,a.cargo,w.turn,0),'activate');assert.equal(a.capacity,3);assert.equal(d.buildRevision,0);
  stepWorld(w,m);assert.equal(d.buildRevision,1);assert.equal(d.receipts[0].status,'active');assert.equal(a.capacity,5);assert.equal(a.energy,60);assert.equal(a.recovery,2);assert.equal(agentEffects(a).maxEnergy,140);
  stepWorld(w,m);stepWorld(w,m);assert.equal(a.energy,140);assert.equal(a.recovery,0);
  w.hazards=[{x:a.x+1,y:a.y}];stepWorld(w,m,1);assert.equal(a.energy,132.3); // .7 work + 7 hazard
  const resource=w.resources[0];a.x=resource.x;a.y=resource.y;a.cargo=4;stepWorld(w,m,4);assert.equal(a.cargo,5);assert.equal(a.energy,131.6);
  a.energy=.5;stepWorld(w,m,0);assert.equal(a.recovery,5);assert.equal(a.energy,0);
  a.recovery=0;a.cargo=4;assert.throws(()=>quoteBuild(d,{...allocation,carrying:0},a.cargo,w.turn,1),/cargo/);
  a.cargo=0;a.energy=130;queueBuild(d,quoteBuild(d,{...allocation,reserve:0},0,w.turn,1),'reduce');stepWorld(w,m,7);assert.equal(a.energy,100);
});
test('progression grants pay exactly once and unlock leaves without charging or minting points',()=>{
  const d=createDevelopment();
  for(let i=0;i<150;i++)awardLifetimeProgress(d,i+1,0,0,0,{action:4,gathered:1,work:0});
  assert.equal(d.activeTurns,150);assert.ok(d.unlocked.includes('efficiency'));assert.ok(d.unlocked.includes('recovery'));assert.equal(pointTotal(d),26);assert.equal(researchBalance(d),21);
  assert.equal(new Set(d.grants.map(g=>g.id)).size,d.grants.length);assert.equal(d.grants.filter(g=>g.id==='observe-30').length,1);
  awardLifetimeProgress(d,151,0,0,3,{action:5,gathered:0,work:0});awardLifetimeProgress(d,152,0,0,0,{action:7,gathered:0,work:0});assert.equal(d.grants.filter(g=>g.id==='deliver-3').length,1);
  assert.equal(pointTotal(d),29);
});
test('property and progression snapshots remain deterministic across batches with 100 agents',()=>{
  const a=enableDevelopment(createWorld(42,100,32)),b=structuredClone(a),m=createModel(3);
  for(const w of [a,b])for(const agent of w.agents){const d=agent.development;queueBuild(d,quoteBuild(d,{carrying:4,reserve:8,tolerance:8},0,0,0),'initial');}
  for(let i=0;i<160;i++)stepWorld(a,m);for(let batch=0;batch<8;batch++)for(let i=0;i<20;i++)stepWorld(b,m);
  assert.deepEqual(a,b);assert.equal(a.rulesVersion,RULES_VERSION);assert.equal(a.agents[0].capacity,7);
});
test('quoted builds persist, activate once, and repeated requests cannot charge twice',async()=>{
  const f=await fixture();try{
    let r=await home(f);const allocation={...emptyAllocation(),carrying:4,reserve:6,tolerance:4};
    const q=await f.request(path(r)+'/build-quote',{revision:r.revision,allocation});assert.equal(q.status,200);assert.equal(q.data.cost,0);assert.equal(q.data.unspent,6);
    const first=await submit(f,r,allocation,0,'first');assert.equal(first.status,200);assert.equal(first.data.state.agents[0].capacity,3);assert.equal(first.data.state.agents[0].development.pending.effectiveTurn,1);
    assert.equal((await submit(f,r,allocation,0,'first')).status,200);
    assert.equal((await submit(f,r,{...allocation,reserve:5},0,'first')).status,409);
    assert.equal((await f.request(path(first.data)+'/build-quote',{revision:first.data.revision,allocation})).status,400);
    r=await step(f,first.data);assert.equal(r.state.agents[0].capacity,7);assert.equal(r.state.agents[0].development.pending,null);
    // Earn research through a real three-unit gather/return cycle. Wait earns none.
    for(const action of [1,1,4,4,4,3,3,5])stepWorld(r.state,createModel(1),action);
    await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(r.state),r.id).run();
    const d=r.state.agents[0].development;assert.ok(researchBalance(d)>=6);
    const moved={...allocation,carrying:2,reserve:8},quote=await f.request(path(r)+'/build-quote',{revision:r.revision,allocation:moved});assert.equal(quote.status,200);assert.equal(quote.data.cost,4);
    const before=researchBalance(d),paid=await submit(f,r,moved,4,'paid');assert.equal(paid.status,200);assert.equal(researchBalance(paid.data.state.agents[0].development),before-4);
    r=await step(f,paid.data);const retry=await submit(f,r,moved,4,'paid');assert.equal(retry.status,200);assert.equal(researchBalance(retry.data.state.agents[0].development),researchBalance(r.state.agents[0].development));assert.equal(retry.data.state.agents[0].development.receipts.length,2);
    const restored=await home(f);assert.equal(restored.state.agents[0].development.buildRevision,2);assert.deepEqual(restored.state.agents[0].development.allocation,moved);
  }finally{await close(f);}
});
test('stale, simultaneous, unaffordable, forged, and cross-owner allocations cannot alter entitlement',async()=>{
  const f=await fixture();try{
    let r=await home(f);const a={...emptyAllocation(),carrying:3};
    assert.equal((await f.request(path(r)+'/build-quote',{revision:0,allocation:{reserve:21},points:200,research:200})).status,400);
    assert.equal((await f.request(path(r)+'/build',{revision:0,allocation:a,catalogVersion:CATALOG_VERSION,quotedCost:0,requestId:'theft'},'player')).status,404);
    const concurrent=await Promise.all([submit(f,r,a,0,'one'),submit(f,r,{...a,reserve:2},0,'two')]);assert.deepEqual(concurrent.map(x=>x.status).sort(),[200,409]);r=concurrent.find(x=>x.status===200).data;
    assert.equal(pointTotal(r.state.agents[0].development),20);assert.equal(researchBalance(r.state.agents[0].development),0);
    const stale=r.revision;r=await step(f,r);
    assert.equal((await f.request(path(r)+'/build-quote',{revision:stale,allocation:a})).status,409);
    const before=JSON.stringify(r.state);assert.equal((await submit(f,r,emptyAllocation(),0,'free-respec')).status,400);
    assert.equal(JSON.stringify((await f.request(path(r))).data.state),before);
    assert.equal((await submit(f,r,{...r.state.agents[0].development.allocation,tolerance:1},99,'forged-price')).status,409);
  }finally{await close(f);}
});
test('comparisons and admin copies preserve home progression and use matched policy snapshots',async()=>{
  const f=await fixture();try{
    let r=await home(f);r=(await submit(f,r,{...emptyAllocation(),reserve:3})).data;r=await step(f,r);
    const before=JSON.stringify(r.state),comparison=await f.request(path(r)+'/compare',{revision:r.revision,allocation:r.state.agents[0].development.allocation});assert.equal(comparison.status,200);assert.deepEqual(comparison.data.current,comparison.data.proposed);assert.equal(comparison.data.rewards,'discarded');assert.equal(JSON.stringify((await f.request(path(r))).data.state),before);
    const copy=(await f.request('/runs',{mode:'admin',sourceRunId:r.id,count:100,seed:55})).data;
    assert.equal(copy.state.agents.length,100);assert.ok(copy.state.agents.every(a=>a.development.scope==='sandbox'&&a.development.allocation.reserve===3));
    const started=await f.request(path(copy)+'/control',{operation:'start',revision:copy.revision,requestId:'fast',pace:100,horizon:35});assert.equal(started.status,200);await Promise.all(f.jobs);
    const finished=(await f.request(path(copy))).data;assert.equal(finished.state.turn,35);assert.equal(finished.state.decisions,0);assert.deepEqual(finished.state.agents[0].development.grants,copy.state.agents[0].development.grants);assert.equal(JSON.stringify((await f.request(path(r))).data.state),before);
  }finally{await close(f);}
});
