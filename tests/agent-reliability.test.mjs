import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment,stepWorld,legalActions,EVENT_HISTORY_LIMIT} from '../game/engine.ts';
import {decideGoal,goalState,STALL_LIMIT} from '../game/instruction-controller.ts';
import {BRIEFING_PRESETS,freshGoalMemory} from '../game/briefing.ts';
import {createGoalPolicy,learnFromExperience,validateGoalPolicy} from '../public/goal-policy.mjs';
import {createModel} from '../public/policy.mjs';
import {practiceWorld,evaluatePractice,evaluationSeeds,PRACTICE_TURN_LIMIT,assessPractice} from '../game/practice-evaluation.ts';
import {comparePractice,recommendedPractice} from '../game/practice-metrics.ts';
import {fixture} from './support.mjs';
const model=createModel(42),plan=BRIEFING_PRESETS[0].plan;
function world(){const w=enableDevelopment(createWorld(42));w.agents[0].instructions.active={id:'fixture',revision:1,effectiveTurn:0,text:'Collect resources',plan:structuredClone(plan)};return w;}
const path=r=>'/runs/'+encodeURIComponent(r.id);
async function checked(f,p,b){const r=await f.request(p,b);assert.ok(r.status<400,JSON.stringify(r));return r.data;}
async function home(f){const b=await checked(f,'/bootstrap');let r=await checked(f,'/runs/'+encodeURIComponent(b.profile.homeRunId));r=await checked(f,path(r)+'/briefing-review',{revision:r.revision,requestId:'brief',presetId:'collect'});r=await checked(f,path(r)+'/briefing',{revision:r.revision,reviewId:'brief'});return checked(f,path(r)+'/control',{operation:'step',revision:r.revision,requestId:'activate'});}
async function batch(f,p){p=await checked(f,path(p)+'/practice-batch',{revision:p.revision});const b=p.state.practice.pending;return checked(f,path(p)+'/practice-learn',{batchId:b.id,policy:learnFromExperience(b.policy,b.transitions)});}
async function close(f){await Promise.all(f.jobs);await f.DB.close();}

test('the recorded south-boundary Wait bias cannot win during stall recovery',()=>{
  const w=world(),a=w.agents[0];Object.assign(a,{x:7,y:11,energy:92,capacity:12});w.turn=29;
  Object.assign(a.development.allocation,{reserve:10,carrying:9,efficiency:4,comprehension:10});
  const i=a.instructions;i.policy.updates=12256;
  // Values observed in the failing run, applied to its new observation key.
  const recorded=[16.98314149,15.58647939,26.39630316,19.92082045,0,0,23.56119239,24.56748818];
  i.policy.q[goalState(w,a,{x:7,y:7,phase:0})]=recorded;
  const legal=legalActions(w,a);assert.equal(recorded.indexOf(Math.max(...recorded.filter((_,n)=>legal[n]))),7);
  Object.assign(i.memory,{recent:Array(8).fill('7,11'),stalled:24,bestDistance:1,target:'0:7,7'});
  stepWorld(w,model);assert.ok(a.lastAction<4);assert.notDeepEqual({x:a.x,y:a.y},{x:7,y:11});assert.equal(i.memory.lastDecision.selection,'recovery');assert.equal(w.events.at(-1).diagnostic.action,a.lastAction);
});

test('observations distinguish distance, boundaries, energy and cargo',()=>{
  const w=world(),a=w.agents[0],target={x:7,y:7,phase:0};a.x=7;a.y=8;
  const near=goalState(w,a,target);a.y=11;const edge=goalState(w,a,target);assert.notEqual(near,edge);
  a.y=9;const farther=goalState(w,a,target);assert.notEqual(near,farther);
  a.energy=10;const tired=goalState(w,a,target);assert.notEqual(farther,tired);a.cargo=1;assert.notEqual(tired,goalState(w,a,target));
  const p=createGoalPolicy();for(const key of [near,edge,farther,tired])p.q[key]=Array(8).fill(0);assert.doesNotThrow(()=>validateGoalPolicy(p));
  assert.throws(()=>validateGoalPolicy({...p,version:'spark-goal-q-v1'}));assert.throws(()=>validateGoalPolicy({...p,q:{'0:1:0:0':Array(8).fill(0)}}));
});

test('productive gathering and requested resting never trigger stationary loop recovery',()=>{
  const w=world(),a=w.agents[0];a.capacity=12;a.development.allocation.carrying=9;a.x=7;a.y=7;a.instructions.active.plan.objectives[0].amount=12;
  for(let n=0;n<10;n++){stepWorld(w,model,4);assert.equal(a.instructions.memory.stalled,0);assert.equal(a.instructions.memory.status,'working');}
  assert.equal(a.cargo,10);
  const rest=world(),b=rest.agents[0];b.development.allocation.reserve=10;b.energy=20;b.instructions.active.plan.restBelow=30;
  for(let n=0;n<20;n++){stepWorld(rest,model,6);assert.equal(b.instructions.memory.stalled,0);assert.equal(b.instructions.memory.status,'working');assert.equal(b.instructions.memory.lastDecision.progress,true);}
  assert.equal(b.energy,120);
});

test('stall outcomes are terminal and completed or stuck agents do not fabricate Wait decisions',()=>{
  const w=world(),a=w.agents[0],samples=[];Object.assign(a.instructions.memory,{stalled:STALL_LIMIT-1,bestDistance:0,target:'0:7,7'});
  stepWorld(w,model,7,samples);assert.equal(a.instructions.memory.status,'stuck');assert.equal(samples.length,1);assert.equal(samples[0].terminal,true);assert.ok(samples[0].reward<-4);assert.ok(samples[0].legal.every(x=>!x));
  const turns=a.development.activeTurns,decisions=w.decisions;stepWorld(w,model);assert.equal(w.decisions,decisions);assert.equal(a.development.activeTurns,turns);assert.equal(a.lastAction,null);assert.equal(w.events.at(-1).diagnostic.selection,'idle');assert.match(w.events.at(-1).text,/No progress/);
  const complete=world();complete.agents[0].instructions.active.plan=structuredClone(BRIEFING_PRESETS[2].plan);stepWorld(complete,model);assert.equal(complete.decisions,0);assert.equal(complete.agents[0].lastAction,null);assert.equal(complete.events.at(-1).diagnostic.status,'complete');
});

test('negative future outcomes propagate and a terminal transition never bootstraps a reward',()=>{
  const p=createGoalPolicy(),state='0:1:1:0:0:0:2:0',nextState='0:1:2:1:0:0:2:0';p.q[nextState]=Array(8).fill(-2);
  const t={state,action:7,reward:-1,nextState,legal:[true,false,false,false,false,false,false,false],terminal:false};
  assert.ok(learnFromExperience(p,[t]).q[state][7]<-.22);
  p.q[nextState][0]=100;assert.equal(learnFromExperience(p,[{...t,terminal:true}]).q[state][7],-.22);
});

test('the diagnostic event history retains 500 immutable entries and idle causes are explicit',()=>{
  const w=world(),a=w.agents[0];for(let n=0;n<550;n++)stepWorld(w,model,7);
  assert.equal(w.events.length,EVENT_HISTORY_LIMIT);const saved=structuredClone(w.events[0]);a.instructions.memory.lastDecision.reason='Changed';assert.deepEqual(w.events[0],saved);
  const empty=enableDevelopment(createWorld());stepWorld(empty,model);assert.equal(empty.events.at(-1).diagnostic.objective,'No briefing');assert.equal(empty.events.at(-1).diagnostic.action,null);
});

test('policy migration archives learned values and preserves the live agent; old practice cannot resume',async()=>{
  const f=await fixture();try{
    let r=await home(f),a=r.state.agents[0];Object.assign(a,{x:7,y:11,energy:92,cargo:2,delivered:14});
    a.instructions.version='spark-briefing-v1';a.instructions.policy={version:'spark-goal-q-v1',updates:12256,q:{'0:1:0:0':[16,15,26,19,0,0,23,24]}};
    const old=structuredClone(a),policy=structuredClone(a.instructions.policy);
    await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(r.state),r.id).run();r=await checked(f,path(r));a=r.state.agents[0];
    assert.equal(r.status,'paused');assert.equal(a.instructions.policy.updates,0);assert.deepEqual(a.instructions.archivedPolicy,policy);assert.deepEqual(a.development,old.development);assert.deepEqual(a.instructions.active,old.instructions.active);
    for(const key of ['x','y','energy','cargo','delivered','recoveries'])assert.equal(a[key],old[key]);
    assert.equal((await checked(f,path(r))).revision,r.revision);
    let p=await checked(f,path(r)+'/practice',{revision:r.revision});p.state.agents[0].instructions.version='spark-briefing-v1';p.state.agents[0].instructions.policy=policy;delete p.state.practice.assessment;p.state.practice.pending={id:'old-batch',policy,transitions:[]};
    await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(p.state),p.id).run();p=await checked(f,path(p));assert.equal(p.state.practice.pending,null);assert.ok(p.state.practice.retiredReason);
    assert.equal((await f.request(path(p)+'/practice-batch',{revision:p.revision})).status,409);
    assert.equal((await f.request(path(r)+'/practice-adopt',{revision:r.revision,practiceId:p.id,experimentalLatest:true})).status,409);
  }finally{await close(f);}
});

test('practice timeout terminates its own final sample before resetting the episode',async()=>{
  const f=await fixture();try{
    const r=await home(f);let p=await checked(f,path(r)+'/practice',{revision:r.revision});p.state.turn=PRACTICE_TURN_LIMIT-1;p.state.agents[0].instructions.memory=freshGoalMemory();p.state.agents[0].cargo=0;p.state.agents[0].energy=100;
    await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(p.state),p.id).run();p=await checked(f,path(p)+'/practice-batch',{revision:p.revision});
    const first=p.state.practice.pending.transitions[0];assert.equal(first.terminal,true);assert.ok(first.reward<0);assert.ok(first.legal.every(x=>!x));assert.ok(p.state.practice.episodes>0);
  }finally{await close(f);}
});

test('practice measures separate trials, keeps its best checkpoint and adopts without live rewards',async()=>{
  const f=await fixture();try{
    let r=await home(f),before=structuredClone(r.state.agents[0]);let p=await checked(f,path(r)+'/practice',{revision:r.revision});
    assert.ok(evaluationSeeds(r.state.seed).every(seed=>seed>=1_000_000_000));assert.ok(p.state.seed<1_000_000_000);
    for(let round=0;round<24;round++)p=await batch(f,p);
    const assessment=p.state.practice.assessment;assert.equal(assessment.latest.updates,p.state.agents[0].instructions.policy.updates);assert.ok(comparePractice(assessment.best.metrics,assessment.baseline)>0);assert.ok(comparePractice(assessment.best.metrics,assessment.latest.metrics)>=0);assert.ok(recommendedPractice(assessment));assert.ok(assessment.best.metrics.successes>=10);
    // These additional seeds were not used to pick the best checkpoint.
    const holdout=evaluatePractice(r.state,assessment.best.policy,900001,model);assert.ok(holdout.successes>=9,JSON.stringify(holdout));
    const bytes=JSON.stringify(p.state.agents[0].instructions.policy);evaluatePractice(r.state,p.state.agents[0].instructions.policy,900002,model);assert.equal(JSON.stringify(p.state.agents[0].instructions.policy),bytes);
    // A later, explicitly bad policy cannot replace a better checkpoint merely by having more updates.
    const snapshot=structuredClone(p.state),best=structuredClone(snapshot.practice.assessment.best);snapshot.agents[0].instructions.policy=createGoalPolicy();snapshot.agents[0].instructions.policy.updates=p.state.agents[0].instructions.policy.updates+1;assessPractice(snapshot,model);assert.deepEqual(snapshot.practice.assessment.best,best);
    r=await checked(f,path(r)+'/practice-adopt',{revision:r.revision,practiceId:p.id});const a=r.state.agents[0];assert.deepEqual(a.instructions.policy,assessment.best.policy);assert.deepEqual(a.development,before.development);for(const key of ['x','y','energy','cargo','delivered','recoveries'])assert.equal(a[key],before[key]);
    console.log('Practice validation / untouched seeds:',JSON.stringify({baseline:assessment.baseline,best:assessment.best.metrics,holdout,updates:a.instructions.policy.updates}));
  }finally{await close(f);}
});

test('adoption rejects stale policy contents and world settings even when update counts match',async()=>{
  const f=await fixture();try{
    const r=await home(f);let p=await checked(f,path(r)+'/practice',{revision:r.revision});p=await batch(f,p);
    const original=structuredClone(r.state);r.state.agents[0].instructions.policy.q['0:1:2:2:0:0:2:0']=[.1,0,0,0,0,0,0,0];
    await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(r.state),r.id).run();assert.equal((await f.request(path(r)+'/practice-adopt',{revision:r.revision,practiceId:p.id,experimentalLatest:true})).status,409);
    await f.DB.prepare('UPDATE runs SET state=$1,config_version=config_version+1 WHERE id=$2').bind(JSON.stringify(original),r.id).run();assert.equal((await f.request(path(r)+'/practice-adopt',{revision:r.revision,practiceId:p.id,experimentalLatest:true})).status,409);
  }finally{await close(f);}
});

test('high-capacity builds learn longer repeating briefings and can practice a changed briefing',async()=>{
  const f=await fixture();try{
    let r=await home(f),a=r.state.agents[0];Object.assign(a.development.allocation,{reserve:10,carrying:9,efficiency:4,comprehension:10});a.capacity=12;
    a.instructions.active.plan={objectives:[{kind:'return',amount:1},{kind:'collect',amount:12}],restBelow:30,avoidHazards:false,whenBlocked:'pause',repeat:true};
    await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(r.state),r.id).run();let p=await checked(f,path(r)+'/practice',{revision:r.revision});
    for(let round=0;round<24;round++)p=await batch(f,p);
    const best=p.state.practice.assessment.best;assert.ok(best.metrics.successes>=10,JSON.stringify(best.metrics));const holdout=evaluatePractice(r.state,best.policy,900003,model);assert.ok(holdout.successes>=9,JSON.stringify(holdout));
    r=await checked(f,path(r)+'/practice-adopt',{revision:r.revision,practiceId:p.id});assert.deepEqual(r.state.agents[0].instructions.policy,best.policy);
    r=await checked(f,path(r)+'/briefing-review',{revision:r.revision,requestId:'change-goal',presetId:'collect'});r=await checked(f,path(r)+'/briefing',{revision:r.revision,reviewId:'change-goal'});r=await checked(f,path(r)+'/control',{operation:'step',revision:r.revision,requestId:'activate-change'});
    assert.deepEqual(r.state.agents[0].instructions.policy,best.policy);let changed=await checked(f,path(r)+'/practice',{revision:r.revision});
    for(let round=0;round<8;round++)changed=await batch(f,changed);
    assert.ok(comparePractice(changed.state.practice.assessment.best.metrics,changed.state.practice.assessment.baseline)>=0);
    assert.ok(changed.state.practice.assessment.best.metrics.successes>=9,JSON.stringify(changed.state.practice.assessment));
    console.log('High-capacity repeating briefing:',JSON.stringify({best:best.metrics,holdout,changedBriefing:changed.state.practice.assessment.best.metrics}));
  }finally{await close(f);}
});
