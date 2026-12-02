import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment,stepWorld} from '../game/engine.ts';
import {createModel} from '../public/policy.mjs';
import {describeWorld} from '../game/visuals.ts';
import {mapTap} from '../lib/map-interaction.ts';

test('stock, depletion and replenishment appear in resource descriptors without altering the world',()=>{
  const w=enableDevelopment(createWorld()),r=w.resources[0];r.stock=0;w.turn=20;w.nextRegeneration=60;
  const original=JSON.stringify(w),v=describeWorld(w).find(v=>v.id===r.id);
  assert.equal(v.resource.typeName,'Material');assert.equal(v.resource.code,'M');assert.equal(v.resource.depleted,true);assert.equal(v.resource.stock,0);assert.equal(v.resource.capacity,20);assert.equal(v.resource.nextRegeneration,40);
  assert.ok(v.properties.some(p=>p.label==='Remaining'&&p.value==='0 / 20 units'));assert.ok(v.properties.some(p=>p.label==='Status'&&p.value.includes('Depleted')));assert.equal(JSON.stringify(w),original);
  w.turn=59;stepWorld(w,createModel(1));const replenished=describeWorld(w).find(v=>v.id===r.id);assert.equal(replenished.resource.stock,1);assert.equal(replenished.resource.depleted,false);assert.equal(replenished.resource.nextRegeneration,60);assert.deepEqual(replenished.primitives,v.primitives);assert.equal(replenished.resource.code,v.resource.code);
  r.stock=20;assert.equal(describeWorld(w).find(v=>v.id===r.id).resource.nextRegeneration,null);
});

test('future resource definitions control identity through shared geometry, including unknown-type fallback',()=>{
  const w=createWorld();w.resourceTypes=[{id:'wood',name:'Wood',code:'WD',shape:'square',tone:'amber'},{id:'ore',name:'Ore',code:'OR',shape:'hexagon',tone:'slate'}];
  w.resources[0].typeId='wood';w.resources[1].typeId='ore';w.resources[2].typeId='future-material';
  const visuals=describeWorld(w),wood=visuals.find(v=>v.id===w.resources[0].id),ore=visuals.find(v=>v.id===w.resources[1].id),unknown=visuals.find(v=>v.id===w.resources[2].id);
  assert.equal(wood.resource.code,'WD');assert.equal(wood.primitives[0].kind,'rect');assert.equal(ore.resource.code,'OR');assert.equal(ore.primitives[0].kind,'polygon');assert.notDeepEqual(wood.primitives,ore.primitives);
  assert.equal(unknown.resource.typeId,'future-material');assert.ok(unknown.resource.code);assert.ok(unknown.label.includes('future-material'));w.resourceTypes.reverse();assert.deepEqual(describeWorld(w).find(v=>v.id===unknown.id),unknown);
  w.resources[0].stock=0;const depleted=describeWorld(w).find(v=>v.id===wood.id);assert.equal(depleted.resource.code,'WD');assert.equal(depleted.resource.tone,'amber');assert.deepEqual(depleted.primitives,wood.primitives);
});

test('map selection survives captured pointerup and ignores dragging, cancellation and pinching',()=>{
  const press={id:4,x:100,y:200,entityId:'resource-1',moved:false};
  assert.equal(mapTap(press,{id:4,x:102,y:201},false),'resource-1');
  assert.equal(mapTap(press,{id:4,x:120,y:200},false),null);
  assert.equal(mapTap({...press,moved:true},{id:4,x:100,y:200},false),null);
  assert.equal(mapTap(press,{id:4,x:100,y:200},true),null);
  assert.equal(mapTap(null,{id:4,x:100,y:200},false),null);
  assert.equal(mapTap(press,{id:5,x:100,y:200},false),null);
});
