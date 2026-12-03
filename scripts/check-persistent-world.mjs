// Exact engine soak; no provider calls, user accounts or live rewards.
// Usage: node scripts/check-persistent-world.mjs [days] [population] [development]
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment} from '../game/engine.ts';
import {createLabWorld,validateLabConfig,advanceLabWorld} from '../game/simulation-lab.ts';
import {conservation,stock} from '../game/economy.ts';
import {pointTotal,researchBalance,assignedPoints} from '../game/development.ts';
import {createModel} from '../public/policy.mjs';
const days=Number(process.argv[2]||1),population=Number(process.argv[3]||10),development=process.argv[4]||'adaptive';
const config=validateLabConfig({mode:'persistent',development,oreRenewal:1800,seeds:[42],population,profiles:['mixed'],horizon:Math.round(days*86400),pace:0,scenario:'balanced',world:{hazardCost:10,regeneration:60},includeSpark:false,toolsEnabled:true,projectEnabled:true,budgetSeconds:600});
const source={runId:'synthetic-soak',revision:0,agent:enableDevelopment(createWorld()).agents[0]},original=JSON.stringify(source),model=createModel(12),start=performance.now();
let w=createLabWorld(config,source),done=false,maxBytes=0,checkpoints=0,priorDelivered=0;
while(!done){const next=advanceLabWorld(w,model,1000);w=next.world;done=next.completed;
  assert.deepEqual(conservation(w),stock());assert.equal(JSON.stringify(source),original);
  for(const a of w.agents){assert.ok(researchBalance(a.development)>=0);assert.ok(assignedPoints(a.development.pending?.allocation||a.development.allocation)<=pointTotal(a.development));assert.ok(a.development.grants.length<=256);assert.ok(a.development.receipts.length<=256);assert.equal(a.cargo,Object.values(a.economy.inventory).reduce((a,b)=>a+b,0));}
  if(++checkpoints%100===0||done){const delivered=w.agents.reduce((sum,a)=>sum+a.delivered,0);if(checkpoints%100===0){assert.ok(delivered>priorDelivered,'The cohort stopped delivering for 100,000 turns');priorDelivered=delivered;}const bytes=JSON.stringify(w).length;maxBytes=Math.max(maxBytes,bytes);console.log(JSON.stringify({checkpoint:w.turn,bytes,seconds:Math.round((performance.now()-start)/1000)}));}
}
const r=w.lab.results[0];console.log(JSON.stringify({days,population,development,seconds:(performance.now()-start)/1000,maxBytes,turns:r.turns,delivered:r.delivered,waitFraction:r.waitFraction,tools:r.tools,projectTurn:r.projectTurn,pointsEarned:r.pointsEarned,researchEarned:r.researchEarned,lifetime:r.lifetime,digest:r.digest}));
