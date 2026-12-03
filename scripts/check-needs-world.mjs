// Synthetic, deterministic soak. No hosted writes, credentials or player-policy updates.
// Usage: node scripts/check-needs-world.mjs [turns=86400] [population=10] [scenario=balanced] [seeds=42,43,44]
import assert from 'node:assert/strict';
import {createWorld,enableDevelopment} from '../game/engine.ts';
import {createLabWorld,validateLabConfig,advanceLabWorld} from '../game/simulation-lab.ts';
import {conservation,stock} from '../game/economy.ts';
import {pointTotal,researchBalance,assignedPoints} from '../game/development.ts';
import {createModel} from '../public/policy.mjs';
const horizon=Number(process.argv[2]||86400),population=Number(process.argv[3]||10),scenario=process.argv[4]||'balanced',seeds=(process.argv[5]||'42,43,44').split(',').map(Number);
const config=validateLabConfig({mode:'needs',development:'adaptive',seeds,population,profiles:['mixed'],horizon,pace:0,scenario,world:{hazardCost:10,regeneration:60},includeSpark:false,toolsEnabled:true,projectEnabled:true,budgetSeconds:600});
const source={runId:'synthetic-needs',revision:0,agent:enableDevelopment(createWorld()).agents[0]},before=JSON.stringify(source),model=createModel(12),start=performance.now();
let w=createLabWorld(config,source),done=false,maxBytes=0;
while(!done){const next=advanceLabWorld(w,model,1000);w=next.world;done=next.completed;
  assert.deepEqual(conservation(w),stock());assert.equal(JSON.stringify(source),before);assert.equal(w.invalidActions,0);
  for(const a of w.agents){const n=a.economy.needs;assert.ok(n.condition>=0&&n.condition<=100);assert.ok(n.history.length<=24);assert.ok(a.development.grants.length<=256);assert.ok(a.development.receipts.length<=256);assert.ok(researchBalance(a.development)>=0);assert.equal(a.development.researchSpent,n.stats.researchSpent+a.economy.activity.respecResearch);assert.ok(assignedPoints(a.development.pending?.allocation||a.development.allocation)<=pointTotal(a.development));assert.equal(a.cargo,Object.values(a.economy.inventory).reduce((n,v)=>n+v,0));}
  if(w.turn%10000===0||done)maxBytes=Math.max(maxBytes,JSON.stringify(w).length);
}
for(const r of w.lab.results)console.log(JSON.stringify({population,scenario,turns:r.turns,seed:r.seed,delivered:r.delivered,stock:r.stock,recoveries:r.recoveries,tools:r.tools,station:r.projectTurn,points:r.pointsEarned,research:r.researchEarned,needs:{...r.needs,agents:undefined},digest:r.digest}));
console.log(JSON.stringify({seconds:(performance.now()-start)/1000,maxBytes,trials:w.lab.results.length}));
