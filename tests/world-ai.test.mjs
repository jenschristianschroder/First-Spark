import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,stepWorld,enableDevelopment} from '../game/engine.ts';
import {createModel} from '../public/policy.mjs';
import {aiState,aiInput,validateAiConfig,applyAiProposal,DEFAULT_AI_CONFIG,MAX_PROMPT_BYTES,WORLD_AI_SYSTEM} from '../game/world-ai.ts';
import {fixture} from './support.mjs';

const result=(operations=[],explanation='Keep the world stable.')=>({proposal:{explanation,operations},model:'gpt-6-luna',provider:'openai',transport:'gateway',inputTokens:120,outputTokens:40,costUsd:0.0002,generationId:'test-generation'});
function world(count=1){const w=createWorld(42,count,count>1?32:12);w.ai=aiState();w.ai.config.enabled=true;return w;}
async function admin(f,config={}){let r=(await f.request('/runs',{mode:'admin',count:1})).data;r=(await f.request(`/runs/${r.id}/control`,{operation:'ai-config',config:{...DEFAULT_AI_CONFIG,enabled:true,...config},revision:r.revision,requestId:crypto.randomUUID()})).data;assert.ok(r.id);return r;}
async function command(f,r,operation,extra={}){return f.request(`/runs/${r.id}/control`,{operation,revision:r.revision,requestId:crypto.randomUUID(),...extra});}
const read=(f,r)=>f.request(`/runs/${r.id}`).then(x=>x.data);
const close=async f=>{await Promise.all(f.jobs);await f.DB.close();};

test('OpenAI proposals are atomic, bounded, and cannot rewrite agent policies',()=>{
  const w=world();w.ai.config.allowance=3;const original=structuredClone(w),node=w.resources[0];
  const valid={explanation:'Make an underused node available.',operations:[{kind:'resource',resourceId:node.id,delta:-1}]};
  const next=applyAiProposal(w,valid,'request',1).world;
  assert.equal(next.resources[0].stock,node.stock-1);assert.deepEqual(next.agents,w.agents);assert.deepEqual(w,original);
  for(const ops of [[...valid.operations,{kind:'resource',resourceId:'unknown',delta:1}],[...valid.operations,...valid.operations],[{kind:'resource',resourceId:node.id,delta:99}],[{kind:'add_hazard',cells:[w.depot]}],[{kind:'remove_hazard',patchId:'initial'}],[{kind:'invent_code',code:'anything'}]])assert.throws(()=>applyAiProposal(w,{explanation:'Invalid.',operations:ops},'bad',1));
  assert.deepEqual(w,original);
});
test('generated hazards obey coverage and expire at their server turn boundary',()=>{
  const w=world();let cell;for(let y=0;y<w.size;y++)for(let x=0;x<w.size;x++)if(!cell&&Math.abs(x-w.depot.x)+Math.abs(y-w.depot.y)>2&&![...w.hazards,...w.resources,...w.agents].some(e=>e.x===x&&e.y===y))cell={x,y};
  const proposal={explanation:'A temporary challenge.',operations:[{kind:'add_hazard',cells:[cell]}]};
  const next=applyAiProposal(w,proposal,'patch',1).world;const h=next.hazards.find(h=>h.patchId==='patch:0');assert.equal(h.expiresAt,601);
  next.turn=599;stepWorld(next,createModel(1),7);assert.ok(next.hazards.some(h=>h.patchId));stepWorld(next,createModel(1),7);assert.ok(!next.hazards.some(h=>h.patchId));
  const removed=applyAiProposal(applyAiProposal(w,proposal,'patch',1).world,{explanation:'Remove the temporary patch.',operations:[{kind:'remove_hazard',patchId:'patch:0'}]},'remove',2).world;assert.deepEqual(removed.hazards,w.hazards);
  w.ai.config.coverage=0;assert.throws(()=>applyAiProposal(w,proposal,'over',1));
});
test('configuration and snapshot enforce provider, size, and privacy boundaries',()=>{
  const w=enableDevelopment(world(100));for(const values of [{model:'other-provider'},{interval:1},{budgetUsd:100},{maxRequests:100},{unknown:true}])assert.throws(()=>validateAiConfig({...DEFAULT_AI_CONFIG,...values},w));
  const input=aiInput('run',3,2,w),serialized=JSON.stringify(input);assert.ok(new TextEncoder().encode(serialized+WORLD_AI_SYSTEM).byteLength<MAX_PROMPT_BYTES);assert.equal(input.world.capabilitySets.length,1);assert.equal(input.world.capabilitySets[0].maxEnergy,100);assert.ok(!serialized.includes('grants'));assert.ok(!serialized.includes('weights'));assert.ok(!serialized.includes('email'));
  assert.deepEqual(applyAiProposal(w,result().proposal,'same',1),applyAiProposal(w,result().proposal,'same',1));
});
test('fresh AI commits one audited result before advancing and rejects 100x',async()=>{
  let calls=0;const f=await fixture({generateWorldAI:async()=>{calls++;return result();},worldAiAvailability:async()=>({ready:true,transport:'gateway',message:'Test fixture'})});
  try{const r=await admin(f);assert.equal(r.pace,10);assert.equal((await command(f,r,'start',{pace:100,horizon:10})).status,400);assert.equal((await f.request('/world-ai/status',undefined,'player')).status,403);
    assert.equal((await command(f,r,'ai-step')).status,200);await Promise.all(f.jobs);const final=await read(f,r);assert.equal(final.status,'completed');assert.equal(final.state.turn,1);assert.equal(final.state.ai.requests,1);assert.equal(final.state.ai.chargedUsd,0.0002);assert.equal(final.state.ai.last.status,'no_change');assert.equal(final.state.ai.nextTurn,601);assert.equal(calls,1);
    const audit=(await f.request(`/runs/${r.id}/ai-events`)).data;assert.equal(audit.length,1);assert.equal(audit[0].status,'no_change');assert.equal(JSON.parse(audit[0].metrics).provider,'openai');
  }finally{await close(f);}
});
test('pause discards an in-flight proposal, preserving its conservative cost reservation',async()=>{
  let signalStarted,release;const started=new Promise(resolve=>signalStarted=resolve),response=new Promise(resolve=>release=resolve);
  const f=await fixture({generateWorldAI:async()=>{signalStarted();return response;}});
  try{const r=await admin(f);await command(f,r,'ai-step');await started;const pending=await read(f,r);assert.equal(pending.state.turn,0);assert.ok(pending.state.ai.pending);assert.equal(pending.state.ai.chargedUsd,0.03);
    await command(f,r,'pause');release(result([{kind:'resource',resourceId:r.state.resources[0].id,delta:-1}]));await Promise.all(f.jobs);const final=await read(f,r);assert.equal(final.status,'paused');assert.equal(final.state.turn,0);assert.deepEqual(final.state.resources,r.state.resources);assert.equal(final.state.ai.chargedUsd,0.03);assert.equal(final.state.ai.pending,null);assert.equal((await f.request(`/runs/${r.id}/ai-events`)).data[0].status,'discarded');
  }finally{release?.(result());await close(f);}
});
test('invalid proposals and provider errors pause without retries or partial changes',async()=>{
  let calls=0;const f=await fixture({generateWorldAI:async input=>{calls++;if(calls===2)throw new Error('401 invalid API key');return result([{kind:'resource',resourceId:input.world.resources[0].id,delta:-1},{kind:'remove_hazard',patchId:'invalid'}]);}});
  try{const r=await admin(f,{allowance:3});await command(f,r,'ai-step');await Promise.all(f.jobs);let final=await read(f,r);assert.equal(final.status,'paused');assert.equal(final.state.turn,0);assert.deepEqual(final.state.resources,r.state.resources);assert.equal(final.state.ai.last.status,'failed');assert.equal(calls,1);
    await command(f,final,'ai-step');await Promise.all(f.jobs);final=await read(f,r);assert.equal(calls,2);assert.equal(final.state.ai.last.status,'failed');assert.match(final.reason,/credentials/);assert.equal(final.state.ai.chargedUsd,0.0302);assert.equal(final.state.turn,0);
  }finally{await close(f);}
});
test('request allowance prevents another provider call and config changes reset cadence',async()=>{
  let calls=0;const f=await fixture({generateWorldAI:async()=>{calls++;return {...result(),costUsd:null};}});
  try{const r=await admin(f,{budgetUsd:0.03,maxRequests:2});await command(f,r,'ai-step');await Promise.all(f.jobs);let current=await read(f,r);await command(f,current,'ai-step');await Promise.all(f.jobs);current=await read(f,r);assert.equal(calls,1);assert.match(current.reason,/spending allowance/);assert.equal(current.state.turn,1);
    const changed=await command(f,current,'ai-config',{config:{...current.state.ai.config,interval:60}});assert.equal(changed.data.state.ai.nextTurn,61);assert.equal(changed.data.config_version,current.config_version+1);
  }finally{await close(f);}
});
test('automatic cadence holds at the evaluation boundary and counts provider wait in achieved pace',async()=>{
  let signalStarted,release,calls=0;const started=new Promise(resolve=>signalStarted=resolve),response=new Promise(resolve=>release=resolve);
  const f=await fixture({generateWorldAI:async input=>{calls++;assert.equal(input.effectiveTurn,60);signalStarted();return response;}});
  try{const r=await admin(f,{interval:60});await command(f,r,'start',{pace:10,horizon:61});await started;const before=await read(f,r);assert.equal(before.state.turn,59);assert.ok(before.state.ai.pending);
    await new Promise(resolve=>setTimeout(resolve,220));assert.equal((await read(f,r)).state.turn,59);release(result());await Promise.all(f.jobs);const final=await read(f,r);assert.equal(final.state.turn,61);assert.equal(final.status,'completed');assert.equal(calls,1);assert.equal(final.state.ai.nextTurn,120);assert.ok(final.elapsed_ms>=6320);assert.equal(final.timed_turns,61);
  }finally{release?.(result());await close(f);}
});
test('request count is enforced independently from spending',async()=>{
  let calls=0;const f=await fixture({generateWorldAI:async()=>{calls++;return result();}});
  try{const r=await admin(f,{maxRequests:1});await command(f,r,'ai-step');await Promise.all(f.jobs);let current=await read(f,r);await command(f,current,'ai-step');await Promise.all(f.jobs);current=await read(f,r);assert.equal(calls,1);assert.match(current.reason,/request limit/);assert.equal(current.state.turn,1);
  }finally{await close(f);}
});
