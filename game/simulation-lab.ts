import {createWorld,enableDevelopment,stepWorld,validateConfig,addEvent} from './engine.ts';
import {freshNeeds,needsReport} from './needs.ts';
import {freshGoalMemory} from './briefing.ts';
import {emptyAllocation,assignedPoints,pointTotal,researchBalance} from './development.ts';
import {agentEconomy,MATERIALS,RESOURCE_TYPES,stock,remainingResources,conservation,economyEffects} from './economy.ts';
import type {World,Agent,Model} from './types.ts';
import type {BotProfile,LabConfig,LabState,LabResult,LabSample} from './lab-types.ts';

export const LAB_VERSION='spark-lab-v2';
export const LAB_PROFILES:BotProfile[]=['mixed','balanced','power','stamina','resilience'];
export class LabError extends Error {status:number;constructor(message:string,status=400){super(message);this.status=status;}}
export function validateLabConfig(value:unknown):LabConfig {
  const c=value as LabConfig;if(!c||typeof c!=='object')throw new LabError('Provide bot simulation settings.');
  if(!Array.isArray(c.seeds)||c.seeds.length<1||c.seeds.length>20||c.seeds.some(n=>!Number.isInteger(n)||n<0||n>2147483647)||new Set(c.seeds).size!==c.seeds.length)throw new LabError('Choose 1–20 different nonnegative seeds.');
  if(!Array.isArray(c.profiles)||!c.profiles.length||c.profiles.length>4||c.profiles.some(p=>!LAB_PROFILES.includes(p))||new Set(c.profiles).size!==c.profiles.length)throw new LabError('Choose 1–4 different bot build profiles.');
  if(c.mode!==undefined&&!['baseline','persistent','needs'].includes(c.mode))throw new LabError('Choose baseline, persistent-world or survive-and-prosper rules.');
  if(c.mode==='needs'&&c.seeds.length*c.profiles.length>12)throw new LabError('Needs-based series support up to 12 trials so decision reports remain a manageable size. Reduce seeds or build profiles.');
  const persistent=c.mode==='persistent'||c.mode==='needs';
  if(c.mode==='needs'&&c.includeSpark)throw new LabError('Survive and prosper currently tests needs-based bots. Spark keeps its existing player policy; use persistent-world rules to include a copy.');
  if(c.development!==undefined&&!['fixed','invest','adaptive'].includes(c.development))throw new LabError('Choose fixed builds, investment or adaptive respecs.');
  if(!persistent&&c.development&&c.development!=='fixed')throw new LabError('Build investment requires persistent-world rules.');
  if(![1,10,100].includes(c.population)||!(persistent?[0,1,10,100]:[1,10,100]).includes(c.pace))throw new LabError('Choose a supported population and speed. Unlimited pace requires persistent-world rules.');
  const maxHorizon=persistent?31_536_000:21_600,maxWork=persistent?50_000_000:20_000_000;
  if(!Number.isInteger(c.horizon)||c.horizon<100||c.horizon>maxHorizon)throw new LabError(`Each trial must run for 100–${maxHorizon.toLocaleString('en-US')} simulation turns.`);
  if(c.population*c.horizon*c.seeds.length*c.profiles.length>maxWork)throw new LabError(`A series is limited to ${maxWork/1_000_000} million agent-turns. Reduce seeds, profiles, population or duration.`);
  if(persistent&&c.oreRenewal!==undefined&&(!Number.isInteger(c.oreRenewal)||c.oreRenewal<60||c.oreRenewal>86400))throw new LabError('Ore prospecting needs an interval of 60–86,400 turns.');
  if(!['balanced','scarce','hazardous'].includes(c.scenario))throw new LabError('Choose a supported scenario.');
  if(!Number.isInteger(c.budgetSeconds)||c.budgetSeconds<60||c.budgetSeconds>7200)throw new LabError('Set a server-time budget between 60 and 7,200 seconds.');
  for(const key of ['includeSpark','toolsEnabled','projectEnabled'] as const)if(typeof c[key]!=='boolean')throw new LabError('Choose whether to include Spark, tools and construction.');
  return {seeds:[...c.seeds],profiles:[...c.profiles],population:c.population,pace:c.pace,horizon:c.horizon,scenario:c.scenario,world:validateConfig(c.world),includeSpark:c.includeSpark,toolsEnabled:c.toolsEnabled,projectEnabled:c.projectEnabled,budgetSeconds:c.budgetSeconds,...(persistent?{mode:c.mode,development:c.development||'fixed',oreRenewal:c.oreRenewal??1800}:{})};
}
export function labCase(config:LabConfig,index:number){return {seed:config.seeds[Math.floor(index/config.profiles.length)],profile:config.profiles[index%config.profiles.length]};}
export const caseCount=(lab:LabState)=>lab.config.seeds.length*lab.config.profiles.length;
function allocation(profile:BotProfile,index:number){
  const selected=profile==='mixed'?(['balanced','power','stamina','resilience'] as const)[index%4]:profile;
  const [carrying,reserve,tolerance]={balanced:[7,7,6],power:[10,5,5],stamina:[5,10,5],resilience:[5,5,10]}[selected];
  return {profile:selected,allocation:{...emptyAllocation(),carrying,reserve,tolerance}};
}
export function createLabWorld(config:LabConfig,source:LabState['source'],caseIndex=0,retained?:LabState):World {
  const item=labCase(config,caseIndex),w=enableDevelopment(createWorld(item.seed,config.population,24,config.world),'sandbox');
  const cognitive=config.mode==='needs',persistent=config.mode==='persistent'||cognitive;
  w.rulesVersion=cognitive?'spark-grid-v5+economy-v3':persistent?'spark-grid-v5+economy-v2':'spark-grid-v4+economy-v1';w.resourceTypes=structuredClone(RESOURCE_TYPES);
  if(config.scenario==='scarce')w.resources=w.resources.slice(0,8);
  w.resources.forEach((r,i)=>r.typeId=i%2===0?'fiber':'ore');
  if(config.scenario==='hazardous'){
    // Stable, visible hazard lanes. No changes to the agent's policy or resources.
    for(let y=2;y<22;y++)for(const x of [8,16])if(!w.resources.some(r=>r.x===x&&r.y===y)&&!(w.depot.x===x&&w.depot.y===y)&&!w.hazards.some(h=>h.x===x&&h.y===y))w.hazards.push({x,y});
  }
  w.economy={version:cognitive?'spark-economy-v3':persistent?'spark-economy-v2':'spark-economy-v1',stock:stock(),project:{x:w.depot.x+3,y:w.depot.y,materials:stock(),work:0,completedAt:null,active:false,nextMaintenance:0,maintenancePaid:0,uptime:0,contributors:{}},initial:remainingResources(w),regenerated:stock(),produced:stock(),consumed:stock(),lost:stock(),toolsEnabled:config.toolsEnabled,projectEnabled:config.projectEnabled,maintenanceInterval:120,...(persistent?{renewal:{interval:config.oreRenewal??1800,nextTurn:config.oreRenewal??1800,discovered:stock(),deposits:0}}:{})};
  w.agents.forEach((a,index)=>{
    if(index===0&&config.includeSpark){
      const copy=structuredClone(source.agent);a.development=copy.development;a.instructions=copy.instructions;
      if(a.development){a.development.scope='sandbox';a.development.pending=null;}
      if(a.instructions){a.instructions.pending=null;a.instructions.memory=freshGoalMemory();delete a.instructions.archivedPolicy;}
      a.economy=agentEconomy('player-policy','generalist','Your saved build');
    }else{
      const build=allocation(item.profile,index);a.development!.allocation=build.allocation;
      a.economy=agentEconomy(cognitive?'needs-bot':'reference-bot',(['generalist','gatherer','gatherer','processor','builder'] as const)[index%5],build.profile);
    }
    if(cognitive)a.economy.needs=freshNeeds();
    if(persistent){a.economy.startingResearch=a.development?researchBalance(a.development):0;a.economy.activity={moves:0,gathers:0,deliveredLoads:0,fullLoads:0,recentFullLoads:[],frameUses:0,productive:0,scarcityWait:0,buildChanges:0,respecs:0,respecResearch:0,lastReview:0,reviewReason:'No build review yet.'};}
    const e=economyEffects(a);a.capacity=e.capacity;a.energy=e.maxEnergy;
  });
  w.lab=retained?{...retained,caseIndex,samples:[]}: {version:cognitive?'spark-lab-v3':persistent?LAB_VERSION:'spark-lab-v1',config,source:structuredClone(source),caseIndex,results:[],samples:[],sequence:0,execution:null};
  w.events=[];addEvent(w,`Trial ${caseIndex+1}: seed ${item.seed}, ${item.profile} bots. ${config.includeSpark?'Spark uses the saved player policy.':cognitive?'Bots pursue survival, security and prosperity with initially empty outcome memory.':'All participants use scripted reference controllers.'} Test progress stays isolated.`);
  sampleLab(w);return w;
}
export function sampleLab(w:World){
  const lab=w.lab;if(!lab||!w.economy)return;
  const sample:LabSample={turn:w.turn,delivered:w.agents.reduce((n,a)=>n+a.delivered,0),stock:{...w.economy.stock},remaining:remainingResources(w),active:w.economy.project.active,waiting:w.agents.filter(a=>a.lastAction===null||a.lastAction===7).length};
  if(w.economy.version==='spark-economy-v3')sample.needs={condition:w.agents.reduce((sum,a)=>sum+a.economy!.needs!.condition,0)/w.agents.length,secure:w.agents.filter(a=>a.economy!.needs!.condition>=65&&w.economy!.stock.fiber>=w.agents.length*2&&a.energy>=economyEffects(a).maxEnergy*.25).length,improvements:w.agents.reduce((sum,a)=>sum+a.economy!.needs!.stats.experiments,0),deliberateIdle:w.agents.reduce((sum,a)=>sum+a.economy!.needs!.stats.deliberateIdle,0)};
  if(lab.samples.at(-1)?.turn===w.turn)lab.samples[lab.samples.length-1]=sample;else lab.samples.push(sample);
}
export function labDigest(w:World){
  const text=JSON.stringify({turn:w.turn,resources:w.resources,hazards:w.hazards,agents:w.agents,economy:w.economy});let hash=2166136261;
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619)>>>0;
  return hash.toString(16).padStart(8,'0');
}
export function finishLabCase(w:World):LabResult {
  const lab=w.lab!,e=w.economy!,item=labCase(lab.config,lab.caseIndex),agents=w.agents;
  if(Object.values(conservation(w)).some(v=>v!==0))throw new LabError('Material conservation failed. This trial cannot be reported as valid.',409);
  sampleLab(w);const total=(fn:(a:Agent)=>number)=>agents.reduce((n,a)=>n+fn(a),0);
  const first=(fn:(a:Agent)=>number|null)=>{const values=agents.map(fn).filter((n):n is number=>n!==null);return values.length?Math.min(...values):null;};
  const original=(a:Agent)=>a.economy!.controller==='player-policy'?lab.source.agent.development:null;
  return {index:lab.caseIndex,...item,turns:w.turn,delivered:total(a=>a.delivered),recoveries:total(a=>a.recoveries),waitFraction:total(a=>a.economy!.waitTurns)/(agents.length*w.turn),stock:{...e.stock},remaining:remainingResources(w),consumed:{...e.consumed},lost:{...e.lost},tools:total(a=>a.economy!.toolsMade),projectTurn:e.project.completedAt,projectUptime:e.project.uptime,contributors:Object.keys(e.project.contributors).length,zeroContributors:agents.filter(a=>a.delivered===0&&a.economy!.processed===0&&a.economy!.contributions===0).length,minimumDelivered:Math.min(...agents.map(a=>a.delivered)),maximumDelivered:Math.max(...agents.map(a=>a.delivered)),pointsEarned:total(a=>a.development?pointTotal(a.development)-(original(a)?pointTotal(original(a)!):20):0),researchEarned:total(a=>a.development?researchBalance(a.development)-(original(a)?researchBalance(original(a)!):0)+(e.version!=='spark-economy-v1'?a.development.researchSpent-(original(a)?.researchSpent||0):0):0),firstRespec:first(a=>a.economy!.firstRespec),firstDelivery:first(a=>a.economy!.firstDelivery),spark:lab.config.includeSpark?{delivered:agents[0].delivered,recoveries:agents[0].recoveries,waiting:agents[0].economy!.waitTurns,status:agents[0].instructions?.memory.status||'No policy'}:null,samples:structuredClone(lab.samples),digest:labDigest(w),...(e.version!=='spark-economy-v1'?{lifetime:{
    accounting:{initial:{...e.initial},regenerated:{...e.regenerated},produced:{...e.produced},carried:Object.fromEntries(MATERIALS.map(k=>[k,total(a=>a.economy!.inventory[k])])) as typeof e.stock,project:{...e.project.materials},residual:conservation(w)},
    renewed:{...e.renewal!.discovered},discoveries:e.renewal!.deposits,frameUses:total(a=>a.economy!.activity!.frameUses),unusedFrames:agents.filter(a=>a.economy!.toolLife===100).length,
    productiveActions:total(a=>a.economy!.activity!.productive),scarcityWait:total(a=>a.economy!.activity!.scarcityWait),buildChanges:total(a=>a.economy!.activity!.buildChanges),respecs:total(a=>a.economy!.activity!.respecs),respecResearch:total(a=>a.economy!.activity!.respecResearch),
    masteryStages:total(a=>(a.development?.growth?.stages||0)-(original(a)?.growth?.stages||0)),unspentPoints:total(a=>a.development?pointTotal(a.development)-assignedPoints(a.development.allocation):0),
    workResearch:total(a=>(a.development?.growth?.workResearch||0)-(original(a)?.growth?.workResearch||0)),recoveryResearch:total(a=>(a.development?.growth?.recoveryResearch||0)-(original(a)?.growth?.recoveryResearch||0)),startingResearch:total(a=>a.economy!.startingResearch||0),respecAlreadyAffordable:agents.filter(a=>(a.economy!.startingResearch||0)>=3).length,
    agents:agents.map(a=>({id:a.id,profile:a.economy!.profile,delivered:a.delivered,productiveActions:a.economy!.activity!.productive,waitTurns:a.economy!.waitTurns,frameUses:a.economy!.activity!.frameUses,buildChanges:a.economy!.activity!.buildChanges,respecs:a.economy!.activity!.respecs,points:pointTotal(a.development!),unspent:pointTotal(a.development!)-assignedPoints(a.development!.allocation),research:researchBalance(a.development!),mastery:a.development!.growth?.stages||0}))
  }}:{}),...(e.version==='spark-economy-v3'?{needs:needsReport(w)}:{})};
}
export function advanceLabWorld(w:World,model:Model,turns:number):{world:World;advanced:number;completed:boolean}{
  let advanced=0;const lab=w.lab!;
  while(advanced<turns&&w.turn<lab.config.horizon){stepWorld(w,model);advanced++;if(w.turn%Math.max(10,Math.floor(lab.config.horizon/24))===0)sampleLab(w);}
  if(w.turn<lab.config.horizon)return {world:w,advanced,completed:false};
  if(!lab.results.some(r=>r.index===lab.caseIndex))lab.results.push(finishLabCase(w));
  if(lab.caseIndex+1>=caseCount(lab))return {world:w,advanced,completed:true};
  return {world:createLabWorld(lab.config,lab.source,lab.caseIndex+1,lab),advanced,completed:false};
}
