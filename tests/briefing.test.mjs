import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment,stepWorld} from '../game/engine.ts';
import {createDevelopment,emptyAllocation,awardProgress} from '../game/development.ts';
import {BRIEFING_PRESETS,instructionCapacity,validateBriefingText,validatePlan,characterCount} from '../game/briefing.ts';
import {createGoalPolicy,learnFromExperience} from '../public/goal-policy.mjs';
import {createModel} from '../public/policy.mjs';
import {fixture} from './support.mjs';
const model=createModel(42),plan=BRIEFING_PRESETS[0].plan;
const path=r=>'/runs/'+encodeURIComponent(r.id);
const home=async f=>{const b=(await f.request('/bootstrap')).data;return (await f.request('/runs/'+encodeURIComponent(b.profile.homeRunId))).data;};
const command=(f,r,operation,extra={})=>f.request(path(r)+'/control',{operation,revision:r.revision,requestId:crypto.randomUUID(),...extra});
const close=async f=>{await Promise.all(f.jobs);await f.DB.close();};
async function brief(f,r,presetId='collect'){const id=crypto.randomUUID(),review=await f.request(path(r)+'/briefing-review',{revision:r.revision,requestId:id,presetId});assert.equal(review.status,200,JSON.stringify(review.data));const applied=await f.request(path(r)+'/briefing',{revision:review.data.revision,reviewId:id});assert.equal(applied.status,200);const active=await command(f,applied.data,'step');assert.equal(active.status,200);return active.data;}
function world(seed,policy=createGoalPolicy(),goal=plan){const w=enableDevelopment(createWorld(seed));w.agents[0].instructions.active={id:'fixture',revision:1,effectiveTurn:0,text:'Synthetic test briefing',plan:goal};w.agents[0].instructions.policy=structuredClone(policy);return w;}

test('instruction capacity grows from achievements and finite comprehension, not repeated decisions',()=>{
 const d=createDevelopment('player');assert.equal(instructionCapacity(d).characters,120);
 for(let n=0;n<300;n++)awardProgress(d,n,n%2,0,0);
 assert.equal(instructionCapacity(d).level,1);assert.equal(instructionCapacity(d).characters,120);
 d.allocation.comprehension=3;assert.equal(instructionCapacity(d).characters,192);assert.equal(instructionCapacity(d).conditions,1);
 d.delivered=3;assert.equal(instructionCapacity(d).level,2);d.delivered=15;d.visited=Array.from({length:24},(_,n)=>String(n));assert.equal(instructionCapacity(d).level,3);
 assert.equal(characterCount('e\u0301🙂'),2);assert.equal(validateBriefingText('é'.repeat(120),instructionCapacity(createDevelopment())),'é'.repeat(120));
 assert.throws(()=>validateBriefingText('a'.repeat(121),instructionCapacity(createDevelopment())));
 assert.throws(()=>validatePlan({...plan,restBelow:30},instructionCapacity(createDevelopment())));
 assert.throws(()=>validatePlan({...plan,objectives:[{kind:'invent',amount:1}]},instructionCapacity(d)));
});
test('empty policies learn useful behavior from experience; held-out seeds improve and inference never trains',()=>{
 let policy=createGoalPolicy();assert.deepEqual(policy.q,{});
 for(let round=0;round<24;round++){let w=world(42+round,policy),samples=[];for(let n=0;n<256;n++){if(['stuck','complete'].includes(w.agents[0].instructions.memory.status))w=world(42+round+n,policy);stepWorld(w,model,undefined,samples);}policy=learnFromExperience(policy,samples);}
 const measure=p=>{let successes=0,delivered=0;for(let seed=1000;seed<1020;seed++){const w=world(seed,p);for(let n=0;n<120;n++){stepWorld(w,model);if(['stuck','complete'].includes(w.agents[0].instructions.memory.status))break;}const a=w.agents[0];successes+=a.delivered>=3&&a.recoveries===0;delivered+=a.delivered;assert.deepEqual(a.instructions.policy,p);}return {successes,delivered};};
 const blank=measure(createGoalPolicy()),trained=measure(policy);assert.ok(trained.successes>=16,JSON.stringify({blank,trained}));assert.ok(trained.successes>=blank.successes+12);console.log('Instruction learning regression (20 held-out seeds):',JSON.stringify({blank,trained,updates:policy.updates}));
});
test('east-west biased policy detects loops and stops; an agent without a briefing waits safely',()=>{
 const w=world(42),a=w.agents[0],p=a.instructions.policy;p.updates=1;
 for(let phase=0;phase<5;phase++)for(let x=0;x<3;x++)for(let y=0;y<3;y++)for(let h=0;h<16;h++)p.q[`${phase}:${x}:${y}:${h}`]=[0,100,0,90,0,0,0,0];
 let exploring=false;for(let n=0;n<150;n++){stepWorld(w,model);exploring||=a.instructions.memory.status==='exploring';if(a.instructions.memory.status==='stuck')break;}
 assert.ok(exploring);assert.equal(a.instructions.memory.status,'stuck');assert.match(a.instructions.memory.message,/No progress/);
 const idle=enableDevelopment(createWorld()),original={x:idle.agents[0].x,y:idle.agents[0].y};for(let n=0;n<40;n++)stepWorld(idle,model);assert.equal(idle.agents[0].x,original.x);assert.equal(idle.agents[0].y,original.y);assert.equal(idle.agents[0].instructions.memory.status,'waiting');
});
test('briefing review, pending activation, owner isolation, and server-only plan authority',async()=>{
 const f=await fixture();try{let r=await home(f);assert.equal((await command(f,r,'start')).status,400);
 assert.equal((await f.request(path(r)+'/briefing',{revision:r.revision,plan,reviewId:'forged'})).status,400);
 assert.equal((await f.request(path(r)+'/briefing-review',{revision:r.revision,text:'a'.repeat(121),requestId:'long'})).status,400);
 assert.equal((await f.request(path(r)+'/briefing-review',{revision:r.revision,presetId:'invent',requestId:'fake'})).status,400);
 assert.equal((await f.request(path(r)+'/briefing-review',{revision:r.revision,presetId:'collect',requestId:'stolen'},'player')).status,404);
 r=await brief(f,r);assert.equal(r.state.agents[0].instructions.active.plan.objectives[0].kind,'collect');assert.equal(r.state.agents[0].instructions.pending,null);assert.equal(r.state.briefingAudit.requests,0);
 const copy=(await f.request('/runs',{sourceRunId:r.id,mode:'admin',count:10})).data;assert.deepEqual(copy.state.agents[0].instructions.policy,r.state.agents[0].instructions.policy);assert.equal(copy.state.agents[0].instructions.memory.stalled,0);
 }finally{await close(f);}
});
test('OpenAI rejects unsupported or failed interpretations and serializes paid requests',async()=>{
 let resolve,calls=0;const f=await fixture({interpretBriefing:async()=>{calls++;return new Promise(r=>resolve=r);}});try{let r=await home(f);
 const pending=f.request(path(r)+'/briefing-review',{revision:r.revision,text:'Build a house.',requestId:'ai-1'});
 for(let n=0;n<100&&!resolve;n++)await new Promise(setImmediate);assert.ok(resolve);
 const during=(await f.request(path(r))).data;assert.ok(during.state.briefingAudit.pending);assert.equal((await command(f,during,'step')).status,409);
 assert.equal((await f.request(path(r)+'/briefing-review',{revision:during.revision,text:'Collect.',requestId:'ai-2'})).status,409);
 resolve({interpretation:{plan,unsupported:['Construction is not supported.']},model:'fixture',inputTokens:8,outputTokens:9});const result=await pending;assert.equal(result.status,200);r=result.data;assert.equal(r.state.briefingAudit.reviews[0].status,'rejected');assert.equal(r.state.briefingAudit.reviews[0].plan,null);assert.equal(calls,1);
 assert.equal((await f.request(path(r)+'/briefing',{revision:r.revision,reviewId:'ai-1'})).status,400);
 }finally{await close(f);}
 const failed=await fixture({interpretBriefing:async()=>{throw new Error('provider timeout');}});try{let r=await brief(failed,await home(failed));const before=r.state.agents[0].instructions.active;const result=await failed.request(path(r)+'/briefing-review',{revision:r.revision,text:'Collect 2 resources and deliver them.',requestId:'timeout'});assert.equal(result.status,200);assert.equal(result.data.state.briefingAudit.pending,null);assert.equal(result.data.state.briefingAudit.reviews.at(-1).status,'failed');assert.deepEqual(result.data.state.agents[0].instructions.active,before);}finally{await close(failed);}
});
test('practice survives retries, rejects forged learning, and adopts only policy without rewards',async()=>{
 const f=await fixture();try{let r=await brief(f,await home(f)),before=structuredClone(r.state.agents[0].development);
 let practice=(await f.request(path(r)+'/practice',{revision:r.revision})).data;assert.ok(practice.state.practice);assert.equal((await command(f,practice,'step')).status,400);
 practice=(await f.request(path(practice)+'/practice-batch',{revision:practice.revision})).data;const batch=practice.state.practice.pending;assert.ok(batch.transitions.length>0);
 const retry=await f.request(path(practice)+'/practice-batch',{revision:practice.revision});assert.deepEqual(retry.data.state.practice.pending,batch);
 assert.equal((await f.request(path(practice)+'/practice-learn',{batchId:batch.id,policy:createGoalPolicy()})).status,400);
 const learned=learnFromExperience(batch.policy,batch.transitions),accepted=await f.request(path(practice)+'/practice-learn',{batchId:batch.id,policy:learned});assert.equal(accepted.status,200);practice=accepted.data;
 const duplicate=await f.request(path(practice)+'/practice-learn',{batchId:batch.id,policy:learned});assert.equal(duplicate.data.revision,practice.revision);
 assert.equal((await f.request(path(r)+'/practice-adopt',{revision:r.revision,practiceId:practice.id},'player')).status,404);
 const adopted=await f.request(path(r)+'/practice-adopt',{revision:r.revision,practiceId:practice.id});assert.equal(adopted.status,200);assert.deepEqual(adopted.data.state.agents[0].development,before);assert.equal(adopted.data.state.agents[0].instructions.policy.updates,learned.updates);
 assert.equal((await f.request(path(r)+'/practice-adopt',{revision:r.revision,practiceId:practice.id})).data.revision,adopted.data.revision);
 r=adopted.data;practice=(await f.request(path(r)+'/practice',{revision:r.revision})).data;practice=(await f.request(path(practice)+'/practice-batch',{revision:practice.revision})).data;const next=practice.state.practice.pending;practice=(await f.request(path(practice)+'/practice-learn',{batchId:next.id,policy:learnFromExperience(next.policy,next.transitions)})).data;
 r=await brief(f,r,'explore');assert.equal((await f.request(path(r)+'/practice-adopt',{revision:r.revision,practiceId:practice.id})).status,409);
 }finally{await close(f);}
});
test('existing catalogs migrate without refunding or deleting progression; shorter capacity protects briefings',async()=>{
 const f=await fixture();try{let r=await home(f),a=r.state.agents[0];a.development.catalogVersion='spark-properties-v1';delete a.development.allocation.comprehension;a.development.allocation.reserve=3;a.development.researchSpent=2;a.development.grants.push({id:'earned',turn:1,label:'Fixture',points:0,research:20});delete a.instructions;
 await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(r.state),r.id).run();r=(await f.request(path(r))).data;assert.equal(r.status,'paused');assert.equal(r.state.agents[0].development.allocation.reserve,3);assert.equal(r.state.agents[0].development.researchSpent,2);assert.equal(r.state.agents[0].development.allocation.comprehension,0);assert.equal(r.state.agents[0].instructions.policy.updates,0);
 r.state.agents[0].development.allocation.comprehension=3;r.state.agents[0].instructions.active={id:'long',revision:1,effectiveTurn:0,text:'x'.repeat(150),plan};
 await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(r.state),r.id).run();const q=await f.request(path(r)+'/build-quote',{revision:r.revision,allocation:{...emptyAllocation(),reserve:3}});assert.equal(q.status,400);assert.match(q.data.error,/Shorten/);
 }finally{await close(f);}
});
test('completed player briefings pause the server runner at the exact finishing turn',async()=>{
 const f=await fixture();try{let r=await home(f);r=(await f.request(path(r)+'/briefing-review',{revision:r.revision,requestId:'home',presetId:'return'})).data;r=(await f.request(path(r)+'/briefing',{revision:r.revision,reviewId:'home'})).data;
 const started=await command(f,r,'start',{horizon:25});assert.equal(started.status,200);await Promise.all(f.jobs);const done=(await f.request(path(r))).data;assert.equal(done.status,'paused');assert.equal(done.state.turn,1);assert.equal(done.timed_turns,1);assert.equal(done.state.agents[0].instructions.memory.status,'complete');assert.match(done.reason,/complete/);assert.equal((await command(f,done,'start')).status,400);
 }finally{await close(f);}
});
test('OpenAI success is reviewed, excessive attempts fail closed, and presets remain usable',async()=>{
 let calls=0;const f=await fixture({interpretBriefing:async()=>{calls++;return {interpretation:{plan,unsupported:[]},model:'fixture',inputTokens:12,outputTokens:14};}});try{let r=await home(f);
 r=(await f.request(path(r)+'/briefing-review',{revision:r.revision,requestId:'success',text:'Bring back three resources.'})).data;assert.equal(r.state.briefingAudit.reviews.at(-1).status,'ready');assert.equal(r.state.agents[0].instructions.active,null);assert.equal(calls,1);
 r.state.briefingAudit.requests=20;await f.DB.prepare('UPDATE runs SET state=$1 WHERE id=$2').bind(JSON.stringify(r.state),r.id).run();assert.equal((await f.request(path(r)+'/briefing-review',{revision:r.revision,requestId:'limit',text:'Collect 3 resources and deliver them.'})).status,400);assert.equal(calls,1);r=await brief(f,r);assert.equal(r.state.agents[0].instructions.active.plan.objectives[0].kind,'collect');
 }finally{await close(f);}
});
test('hazard avoidance, rest phase, ordered goals and one fallback have explicit state',()=>{
 const w=world(72,createGoalPolicy(),{...plan,restBelow:30,avoidHazards:true});const a=w.agents[0];a.energy=20;w.hazards=[{x:a.x+1,y:a.y}];
 for(let n=0;n<10;n++){const x=a.x,y=a.y;stepWorld(w,model);assert.ok(!(a.x===x+1&&a.y===y&&w.hazards.some(h=>h.x===a.x&&h.y===a.y)));}assert.ok(a.instructions.memory.message);assert.ok(a.instructions.memory.target==='rest');
 const ordered=world(42,createGoalPolicy(),{...plan,objectives:[{kind:'return',amount:1},{kind:'explore',amount:3}]});stepWorld(ordered,model);assert.equal(ordered.agents[0].instructions.memory.objective,1);assert.equal(ordered.agents[0].instructions.memory.completed,1);
 const fallback=world(42,createGoalPolicy(),{...plan,whenBlocked:'return'});fallback.resources=[];stepWorld(fallback,model);assert.equal(fallback.agents[0].instructions.memory.fallbackUsed,true);assert.equal(fallback.agents[0].instructions.memory.status,'stuck');assert.match(fallback.agents[0].instructions.memory.message,/Returned to the depot/);
});
test('goal-conditioned inference stays deterministic across batching for 100 agents',()=>{
 const first=enableDevelopment(createWorld(42,100,32));for(const a of first.agents)a.instructions.active={id:'fixture',revision:1,effectiveTurn:0,text:'Explore',plan:BRIEFING_PRESETS[1].plan};const second=structuredClone(first);
 for(let n=0;n<60;n++)stepWorld(first,model);for(let batch=0;batch<6;batch++)for(let n=0;n<10;n++)stepWorld(second,model);assert.deepEqual(first,second);assert.equal(first.invalidActions,0);
});
