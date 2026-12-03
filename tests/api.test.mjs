import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './support.mjs';

const path=r=>'/runs/'+encodeURIComponent(r.id);
const admin=async f=>(await f.request('/runs',{mode:'admin',count:1})).data;
const home=async f=>{const b=(await f.request('/bootstrap')).data;return (await f.request('/runs/'+encodeURIComponent(b.profile.homeRunId))).data;};
const command=(f,r,operation,extra={})=>f.request(path(r)+'/control',{operation,revision:r.revision,requestId:crypto.randomUUID(),...extra});
const close=async f=>{await Promise.all(f.jobs);await f.DB.close();};

test('authentication, explicit admin role, owner isolation, and canonical agent persistence',async()=>{
  const f=await fixture();try{
    assert.equal((await f.request('/bootstrap',undefined,null)).status,401);
    assert.equal((await f.request('/bootstrap',undefined,null,{'oai-authenticated-user-id':'owner','oai-authenticated-user-email':'owner@example.test'})).status,401);
    assert.equal((await f.request('/bootstrap',undefined,'owner',{},false)).data.admin,false);
    const owner=(await f.request('/bootstrap')).data,player=(await f.request('/bootstrap',undefined,'player')).data;
    assert.equal(owner.admin,true);assert.equal(player.admin,false);
    assert.equal((await f.request('/runs',{mode:'admin',count:100},'player',{'x-role':'admin'})).status,403);
    assert.equal((await f.request('/runs/'+encodeURIComponent(owner.profile.homeRunId),undefined,'player')).status,404);
    assert.equal((await f.request('/runs',{mode:'practice'},'owner',{origin:'https://evil.test'})).status,403);
    assert.equal((await f.request('/bootstrap')).data.profile.homeRunId,owner.profile.homeRunId);
    const r=await home(f);assert.equal(r.model_id,owner.profile.baseline_id);assert.equal(r.state.agents[0].development.scope,'player');
    assert.equal((await command(f,r,'start',{pace:100,horizon:5})).status,400);
    assert.equal((await command(f,r,'config',{config:{hazardCost:0,regeneration:10}})).status,400);
  }finally{await close(f);}
});
test('duplicate and stale steps cannot advance the same world twice; teaching routes are retired',async()=>{
  const f=await fixture();try{const r=await home(f),body={operation:'step',revision:r.revision,requestId:'step-1'};
    const first=await f.request(path(r)+'/control',body);assert.equal(first.status,200);assert.equal(first.data.state.turn,1);
    assert.equal((await f.request(path(r)+'/control',body)).data.state.turn,1);
    assert.equal((await f.request(path(r)+'/control',{...body,requestId:'stale'})).status,409);
    assert.equal((await command(f,first.data,'teach',{action:1})).status,410);
    assert.equal((await f.request(path(r)+'/fork',{traceId:'anything'})).status,410);
    assert.equal((await f.request('/models',{model:{}})).status,410);assert.equal((await f.request('/evaluate',{})).status,410);
  }finally{await close(f);}
});
test('server-owned execution completes after start without client polling',async()=>{
  const f=await fixture();try{const r=await admin(f),started=await command(f,r,'start',{pace:100,horizon:5});assert.equal(started.status,200);assert.equal(started.data.status,'running');await Promise.all(f.jobs);
    const complete=(await f.request(path(r))).data;assert.equal(complete.status,'completed');assert.equal(complete.state.turn,5);assert.equal(complete.timed_turns,5);assert.ok(complete.elapsed_ms>0);
  }finally{await close(f);}
});
test('pause wins over active worker with stale viewer revision',async()=>{
  const f=await fixture();try{const r=await admin(f);await command(f,r,'start',{pace:100,horizon:200});await new Promise(resolve=>setTimeout(resolve,80));const paused=await command(f,r,'pause');assert.equal(paused.status,200);await Promise.all(f.jobs);const final=(await f.request(path(r))).data;assert.equal(final.status,'paused');assert.equal(final.state.turn,paused.data.state.turn);assert.equal(final.timed_turns,final.state.turn);
  }finally{await close(f);}
});
test('configuration schedules future regeneration and single-step turns do not inflate pace',async()=>{
  const f=await fixture();try{let r=await admin(f);for(let i=0;i<3;i++)r=(await command(f,r,'step')).data;assert.equal(r.timed_turns,0);const changed=await command(f,r,'config',{config:{hazardCost:0,regeneration:10}});assert.equal(changed.status,200);assert.equal(changed.data.state.nextRegeneration,13);assert.equal(changed.data.config_version,2);assert.equal((await command(f,changed.data,'config',{config:{hazardCost:99,regeneration:10}})).status,400);
  }finally{await close(f);}
});

test('completed session horizons roll forward without resetting world history',async()=>{
  const f=await fixture();try{
    const r=await admin(f);r.state.turn=21600;r.horizon=21600;
    await f.DB.prepare('UPDATE runs SET state=$1,horizon=$2 WHERE id=$3').bind(JSON.stringify(r.state),r.horizon,r.id).run();
    const tooFar=await command(f,r,'start',{pace:100,horizon:43201});assert.equal(tooFar.status,400);
    const started=await command(f,r,'start',{pace:100,horizon:21602});assert.equal(started.status,200);await Promise.all(f.jobs);
    const done=(await f.request(path(r))).data;assert.equal(done.state.turn,21602);assert.equal(done.timed_turns,2);assert.equal(done.state.seed,r.state.seed);
  }finally{await close(f);}
});
