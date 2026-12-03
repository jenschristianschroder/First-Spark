import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment,stepWorld,legalActions} from '../game/engine.ts';
import {createModel} from '../public/policy.mjs';
import {createDevelopment,pointTotal,researchBalance,assignedPoints,effects,investmentLimit,quoteBuild,queueBuild} from '../game/development.ts';
import {awardLifetimeProgress,recoveryResearch,masteryThreshold} from '../game/lifetime-progression.ts';
import {createLabWorld,validateLabConfig,advanceLabWorld,finishLabCase,labDigest} from '../game/simulation-lab.ts';
import {conservation,stock,economyAction,frameWorthMaking,chooseBotAction} from '../game/economy.ts';
import {decideGoal,resumeRecoverableStall,STALL_LIMIT} from '../game/instruction-controller.ts';
import {BRIEFING_PRESETS} from '../game/briefing.ts';
import {advanceLabBatch} from '../game/lab-runner.ts';
import {controlLab} from '../game/lab-api.ts';
const model=createModel(12);
const config=(extra={})=>validateLabConfig({mode:'persistent',development:'adaptive',oreRenewal:1800,seeds:[42],population:10,profiles:['mixed'],horizon:86400,pace:0,scenario:'balanced',world:{hazardCost:10,regeneration:60},includeSpark:false,toolsEnabled:true,projectEnabled:true,budgetSeconds:600,...extra});
const source=()=>({runId:'test',revision:0,agent:enableDevelopment(createWorld()).agents[0]});
function briefWorld(){const w=enableDevelopment(createWorld()),a=w.agents[0];a.instructions.active={id:'fixture',revision:1,effectiveTurn:0,text:'Collect and retry',plan:{...structuredClone(BRIEFING_PRESETS[0].plan),whenBlocked:'explore',repeat:true}};return w;}

test('wait/rest cannot farm progression; recovery research is capped and requires active deployment',()=>{
  const d=createDevelopment();for(let turn=1;turn<=900;turn++){awardLifetimeProgress(d,turn,5,5,0,{action:turn%2?7:6,gathered:0,work:0});recoveryResearch(d,turn);}
  assert.equal(pointTotal(d),20);assert.equal(researchBalance(d),3);assert.equal(d.activeTurns,0);assert.equal(d.growth.recoveryGrants,1);
  d.researchSpent=3;for(let turn=901;turn<=1200;turn++)recoveryResearch(d,turn);assert.equal(researchBalance(d),3);assert.equal(pointTotal(d),20);
  const w=enableDevelopment(createWorld());for(let i=0;i<600;i++)stepWorld(w,model);assert.equal(researchBalance(w.agents[0].development),0);
  const active=briefWorld();active.resources.forEach(r=>r.stock=0);active.nextRegeneration=10000;for(let i=0;i<600;i++)stepWorld(active,model);assert.equal(researchBalance(active.agents[0].development),3);assert.equal(pointTotal(active.agents[0].development),20);
});

test('only new exploration, successful gathering, delivery and useful work earn progression',()=>{
  const d=createDevelopment();for(let turn=1;turn<=400;turn++)awardLifetimeProgress(d,turn,turn%2,0,0,{action:turn%2,gathered:0,work:0});
  assert.equal(d.activeTurns,2);assert.equal(pointTotal(d),20);assert.equal(d.growth.contribution,2);
  for(let i=1;i<=100;i++)awardLifetimeProgress(d,400+i,0,0,0,{action:4,gathered:1,work:0});
  assert.equal(d.growth.workResearch,5);assert.equal(d.growth.contribution,2);
  awardLifetimeProgress(d,501,0,0,250,{action:5,gathered:0,work:0});assert.equal(d.growth.stages,1);
  awardLifetimeProgress(d,502,0,0,0,{action:8,gathered:0,work:1});assert.equal(d.growth.contribution,253);
});

test('rewards compact without losing balances or repeating milestones, and mastery opens bounded investments',()=>{
  const d=createDevelopment();let expectedPoints=20,expectedResearch=0;
  for(let turn=1;turn<=30000;turn++){const grants=awardLifetimeProgress(d,turn,0,0,turn%5===0?1:0,{action:5,gathered:1,work:0});for(const g of grants){expectedPoints+=g.points;expectedResearch+=g.research;}}
  assert.ok(d.grants.length<=256);assert.ok(d.growth.archivedGrants>0);assert.equal(pointTotal(d),expectedPoints);assert.equal(researchBalance(d),expectedResearch);assert.ok(d.growth.stages>=5);
  assert.equal(investmentLimit('carrying',d),10+Math.floor(d.growth.stages/5)*5);assert.equal(effects({carrying:20}).capacity,18);assert.equal(effects({reserve:20}).maxEnergy,250);
  const before=pointTotal(d);awardLifetimeProgress(d,30001,0,0,0,{action:7,gathered:0,work:0});assert.equal(pointTotal(d),before);assert.ok(masteryThreshold(20)>masteryThreshold(19));
  for(let i=0;i<300;i++){const allocation={...d.allocation,carrying:i%2?1:0};const quote=quoteBuild(d,allocation,0,i,0);const receipt=queueBuild(d,quote,'change-'+i);if(receipt){d.allocation=receipt.allocation;d.buildRevision=receipt.buildRevision;receipt.status='active';d.pending=null;}}
  assert.ok(d.receipts.length<=256);assert.ok(d.buildRevision>256);assert.equal(pointTotal(d),expectedPoints);
});

test('a depleted target returns partial cargo and target selection does not switch every turn',()=>{
  const w=briefWorld(),a=w.agents[0],r=w.resources[0];a.x=r.x;a.y=r.y;a.cargo=1;a.instructions.memory.resourceId=r.id;
  const original=decideGoal(w,a,legalActions(w,a)).target;const other=w.resources[1];other.x=a.x;other.y=a.y;
  assert.deepEqual(decideGoal(w,a,legalActions(w,a)).target,original);r.stock=0;
  assert.equal(decideGoal(w,a,legalActions(w,a)).target.phase,1);assert.equal(a.instructions.memory.returnPartial,true);
});

test('explore fallback stalls retry with a bounded cooldown; deliberate pause and practice remain terminal',()=>{
  const w=briefWorld(),a=w.agents[0],m=a.instructions.memory;m.stalled=STALL_LIMIT;m.fallbackUsed=true;m.resourceId=w.resources[0].id;
  const policy=JSON.stringify(a.instructions.policy);assert.equal(decideGoal(w,a,legalActions(w,a)),null);assert.equal(m.status,'waiting');assert.equal(m.retryAt,30);assert.ok(m.blockedResources.length);
  w.turn=29;assert.equal(decideGoal(w,a,legalActions(w,a)),null);w.turn=30;assert.ok(decideGoal(w,a,legalActions(w,a)));assert.equal(JSON.stringify(a.instructions.policy),policy);
  Object.assign(m,{status:'stuck',message:'No progress after 48 decisions. Practice or revise the briefing.'});resumeRecoverableStall(w);assert.equal(m.status,'waiting');assert.equal(m.retryAt,w.turn);
  const explicit=briefWorld();explicit.agents[0].instructions.active.plan.whenBlocked='pause';explicit.agents[0].instructions.memory.stalled=STALL_LIMIT;decideGoal(explicit,explicit.agents[0],legalActions(explicit,explicit.agents[0]));assert.equal(explicit.agents[0].instructions.memory.status,'stuck');
  const practice=briefWorld();Object.assign(practice.agents[0].instructions.memory,{stalled:STALL_LIMIT,fallbackUsed:true});decideGoal(practice,practice.agents[0],legalActions(practice,practice.agents[0]),true);assert.equal(practice.agents[0].instructions.memory.status,'stuck');
});

test('ore discoveries conserve materials, paid bot development respects budgets, and snapshots stay untouched',()=>{
  const src=source(),before=JSON.stringify(src),w=createLabWorld(config({horizon:6000,world:{hazardCost:0,regeneration:60}}),src);
  for(let i=0;i<6000;i++){stepWorld(w,model);if(i%100===0)assert.deepEqual(conservation(w),stock());}
  assert.equal(JSON.stringify(src),before);assert.deepEqual(conservation(w),stock());assert.ok(w.economy.renewal.deposits>0);
  const r=finishLabCase(w);assert.deepEqual(r.lifetime.accounting.residual,stock());assert.ok(r.lifetime.buildChanges>0);assert.ok(r.lifetime.respecs>0);assert.equal(r.lifetime.respecResearch,r.lifetime.respecs*3);assert.ok(r.researchEarned>0);
  for(const a of w.agents){assert.ok(assignedPoints(a.development.pending?.allocation||a.development.allocation)<=pointTotal(a.development));assert.ok(researchBalance(a.development)>=0);assert.equal(a.development.researchSpent,a.economy.activity.respecResearch);}
  const copied=createLabWorld(config({includeSpark:true,population:1,horizon:1000}),src);for(let i=0;i<1000;i++)stepWorld(copied,model);assert.deepEqual(copied.agents[0].development.allocation,src.agent.development.allocation);assert.equal(copied.agents[0].economy.activity.buildChanges,0);
});

test('frames require demonstrated demand and concurrent processing cannot create excess alloy',()=>{
  const w=createLabWorld(config({projectEnabled:false}),source()),a=w.agents[0];w.economy.stock={fiber:20,ore:20,alloy:0};
  assert.equal(frameWorthMaking(w,a),false);economyAction(w,a,8,()=>{});assert.equal(w.economy.stock.alloy,0);
  a.economy.activity.recentFullLoads=[0,0];assert.equal(frameWorthMaking(w,a),true);economyAction(w,a,8,()=>{});economyAction(w,w.agents[1],8,()=>{});assert.equal(w.economy.stock.alloy,1);
  const crowded=createLabWorld(config({population:100}),source());crowded.agents[0].economy.activity.recentFullLoads=[0,0];assert.equal(frameWorthMaking(crowded,crowded.agents[0]),false);
});

test('persistent replay is deterministic across batch sizes and supports a bounded year workload',()=>{
  const c=config({horizon:4000}),src=source();let a=createLabWorld(c,src),b=structuredClone(a),done=false;
  while(!done){const n=advanceLabWorld(a,model,17);a=n.world;done=n.completed;}done=false;while(!done){const n=advanceLabWorld(b,model,997);b=n.world;done=n.completed;}
  assert.equal(labDigest(a),labDigest(b));assert.deepEqual(a.lab.results,b.lab.results);
  assert.equal(config({population:1,horizon:31536000}).horizon,31536000);assert.throws(()=>config({population:100,horizon:31536000}));assert.throws(()=>config({horizon:31536001}));assert.throws(()=>config({mode:'baseline',development:'adaptive'}));
});

test('unlimited pace still checkpoints bounded batches; budget extension is explicit and idempotent',async()=>{
  let run={id:'test',owner_id:'owner',mode:'admin',status:'running',revision:0,pace:0,timed_turns:0,elapsed_ms:0,lease:'token',lease_until:100000,state:createLabWorld(config({horizon:5000,budgetSeconds:60}),source())};
  run.state.lab.execution={startedAt:1000,baseElapsed:0,baseTurns:0,workflowId:'fixture'};
  const repo={read:async()=>structuredClone(run),model:async()=>model,save:async(next,revision)=>{if(run.revision!==revision)return false;run=structuredClone({...next,revision:revision+1});return true;}};
  const first=await advanceLabBatch('token',0,repo,()=>1001);assert.equal(run.timed_turns,1000);assert.equal(first.delayMs,0);
  await advanceLabBatch('token',0,repo,()=>1002);assert.equal(run.timed_turns,1000);
  await advanceLabBatch('token',1,repo,()=>61001);assert.equal(run.status,'paused');const checkpoint=labDigest(run.state);
  const frozen=JSON.stringify(run.state.lab.config),body={operation:'extend-budget',requestId:'extend',revision:run.revision};await controlLab(structuredClone(run),body,repo);await controlLab(structuredClone(run),body,repo);
  assert.equal(run.state.lab.budgetSeconds,660);assert.equal(labDigest(run.state),checkpoint);assert.equal(JSON.stringify(run.state.lab.config),frozen);
  await controlLab(structuredClone(run),{operation:'start',requestId:'resume',revision:run.revision},repo,async()=> 'new-workflow');assert.equal(run.status,'running');assert.notEqual(run.lease,'token');
});

test('historical baseline results match the previous committed engine',()=>{
  const expected={1:'0dfbe567',10:'cc5aee7d',100:'07377b4d'};
  for(const population of [1,10,100]){const c=config({mode:'baseline',development:'fixed',population,pace:100,horizon:1200});const w=advanceLabWorld(createLabWorld(c,source()),model,1200).world;assert.equal(w.lab.version,'spark-lab-v1');assert.equal(w.lab.results[0].digest,expected[population]);}
});


test('reference bots keep returning partial loads when crossing another stocked deposit',()=>{
  const w=createLabWorld(config({population:1,development:'fixed'}),source()),a=w.agents[0];
  Object.assign(a,{x:13,y:12,cargo:5,energy:100});a.economy.inventory.fiber=5;a.economy.targetResource='resource-2';
  assert.equal(chooseBotAction(w,a),2);assert.equal(a.economy.returningCargo,true);a.y=13;
  // This is a stocked fiber cell. The old controller switched back to seeking ore here.
  assert.ok(w.resources.some(r=>r.x===a.x&&r.y===a.y&&r.stock>0));assert.equal(chooseBotAction(w,a),3);
  a.x=w.depot.x;a.y=w.depot.y;stepWorld(w,model);assert.equal(a.cargo,0);assert.equal(a.delivered,5);assert.equal(a.economy.returningCargo,undefined);
});

test('a solo adaptive reference bot keeps contributing beyond the former late-session loop',()=>{
  const w=createLabWorld(config({population:1,horizon:86400}),source());let prior=0;
  for(let block=0;block<6;block++){for(let i=0;i<10000;i++)stepWorld(w,model);assert.ok(w.agents[0].delivered>prior+100);prior=w.agents[0].delivered;assert.deepEqual(conservation(w),stock());}
});
