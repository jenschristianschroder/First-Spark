// Versioned prototype balance and allocation accounting. No world simulation runs here.
export const CATALOG_VERSION = 'spark-properties-v2';
export const STARTING_POINTS = 20;
export type Allocation = Record<string, number>;
export type Property = { id:string; label:string; description:string; children:{id:string;label:string;description:string;cap:number;unlockAt:number;effect:keyof Effects}[] };
export type Effects = { capacity:number; maxEnergy:number; actionCost:number; hazardReduction:number; recoveryTurns:number; instructionBonus:number };
export const PROPERTIES:Property[] = [
  {id:'cognition',label:'Cognition',description:'Hold more detailed instructions.',children:[
    {id:'comprehension',label:'Comprehension',description:'+24 briefing characters per point. Every 3 points allows another condition; every 5 allows another objective, within level limits.',cap:10,unlockAt:0,effect:'instructionBonus'}]},
  {id:'power',label:'Power',description:'Carry more on each trip.',children:[
    {id:'carrying',label:'Carrying strength',description:'More cargo space; gains diminish above ten invested points.',cap:10,unlockAt:0,effect:'capacity'}]},
  {id:'stamina',label:'Stamina',description:'Keep working for longer.',children:[
    {id:'reserve',label:'Energy reserve',description:'More maximum energy, with diminishing gains above ten points. Allocation does not refill energy.',cap:10,unlockAt:0,effect:'maxEnergy'},
    {id:'efficiency',label:'Energy efficiency',description:'Reduce movement, gather, and deposit energy by 0.05 per point.',cap:10,unlockAt:60,effect:'actionCost'}]},
  {id:'resilience',label:'Resilience',description:'Withstand hazards and recover sooner.',children:[
    {id:'tolerance',label:'Hazard tolerance',description:'Reduce hazard entry energy by one per point, to a minimum of zero.',cap:10,unlockAt:0,effect:'hazardReduction'},
    {id:'recovery',label:'Recovery rate',description:'One fewer recovery turn per point, down to two turns. Existing recovery stays unchanged.',cap:8,unlockAt:150,effect:'recoveryTurns'}]},
];
export const LEAVES = PROPERTIES.flatMap(p=>p.children);
export const EFFECT_LABELS:Record<keyof Effects,string> = {capacity:'Cargo capacity',maxEnergy:'Maximum energy',actionCost:'Energy per work action',hazardReduction:'Hazard energy blocked',recoveryTurns:'Recovery duration',instructionBonus:'Extra briefing characters'};
export const emptyAllocation = ():Allocation => Object.fromEntries(LEAVES.map(p=>[p.id,0]));
export const assignedPoints = (allocation:Allocation) => Object.values(allocation).reduce((n,v)=>n+v,0);
export const scaledInvestment=(n:number)=>n<=10?n:10+5*Math.log2(1+(n-10)/10);
export function effects(allocation:Allocation = {}):Effects {
  return {instructionBonus:24*(allocation.comprehension||0),capacity:3+Math.floor(scaledInvestment(allocation.carrying||0)),maxEnergy:100+Math.round(10*scaledInvestment(allocation.reserve||0)),actionCost:Math.round((1-.05*(allocation.efficiency||0))*100)/100,hazardReduction:allocation.tolerance||0,recoveryTurns:10-(allocation.recovery||0)};
}
export type Grant = {id:string;turn:number;label:string;points:number;research:number};
export type BuildReceipt = {requestId:string;allocation:Allocation;cost:number;buildRevision:number;effectiveTurn:number;status:'pending'|'active'};
export type Growth = {version:1;contribution:number;stages:number;productiveActions:number;researchCycles:number;recoveryTurns:number;recoveryGrants:number;archivedPoints:number;archivedResearch:number;archivedGrants:number;milestones:string[];workResearch:number;recoveryResearch:number};
export type Development = {
  catalogVersion:string; scope:'player'|'sandbox'; allocation:Allocation; buildRevision:number;
  pending:BuildReceipt|null; receipts:BuildReceipt[]; grants:Grant[]; researchSpent:number;
  unlocked:string[]; activeTurns:number; visited:string[]; delivered:number;
  growth?:Growth;
};
export function createDevelopment(scope:Development['scope']='sandbox'):Development {
  return {catalogVersion:CATALOG_VERSION,scope,allocation:emptyAllocation(),buildRevision:0,pending:null,receipts:[],grants:[{id:'initial',turn:0,label:'Starting allocation',points:STARTING_POINTS,research:0}],researchSpent:0,unlocked:LEAVES.filter(p=>p.unlockAt===0).map(p=>p.id),activeTurns:0,visited:[],delivered:0};
}
export const pointTotal=(d:Development)=>(d.growth?.archivedPoints||0)+d.grants.reduce((n,g)=>n+g.points,0);
export const researchBalance=(d:Development)=>(d.growth?.archivedResearch||0)+d.grants.reduce((n,g)=>n+g.research,0)-d.researchSpent;
export const investmentLimit=(id:string,d:Development)=>{const p=LEAVES.find(p=>p.id===id);if(!p)return 0;return p.cap+(['carrying','reserve'].includes(id)?Math.floor((d.growth?.stages||0)/5)*5:0);};
export class DevelopmentError extends Error {}
export function validateAllocation(value:unknown,d:Development):Allocation {
  if(d.catalogVersion!==CATALOG_VERSION)throw new DevelopmentError('This build uses a different balance catalog. Refresh before editing.');
  if(!value||typeof value!=='object'||Array.isArray(value))throw new DevelopmentError('Provide property point values.');
  const raw=value as Allocation,allocation=emptyAllocation();
  if(Object.keys(raw).some(id=>!LEAVES.some(p=>p.id===id)))throw new DevelopmentError('An unknown property cannot receive points.');
  for(const p of LEAVES){const n=raw[p.id]??0,limit=investmentLimit(p.id,d);if(!Number.isInteger(n)||n<0||n>limit)throw new DevelopmentError(`${p.label} needs a whole number from 0 to ${limit}.`);if(n>0&&!d.unlocked.includes(p.id))throw new DevelopmentError(`${p.label} is still locked.`);allocation[p.id]=n;}
  if(assignedPoints(allocation)>pointTotal(d))throw new DevelopmentError('This allocation exceeds your available points.');
  return allocation;
}
export type BuildQuote={allocation:Allocation;catalogVersion:string;buildRevision:number;revision:number;effectiveTurn:number;removed:number;cost:number;researchAfter:number;unspent:number;changed:boolean;before:Effects;after:Effects};
export function quoteBuild(d:Development,value:unknown,cargo:number,turn:number,revision:number):BuildQuote {
  if(d.pending)throw new DevelopmentError('A build is pending. Advance one server turn before changing it again.');
  const allocation=validateAllocation(value,d),removed=LEAVES.reduce((n,p)=>n+Math.max(0,d.allocation[p.id]-allocation[p.id]),0),cost=removed?2+removed:0;
  const changed=LEAVES.some(p=>d.allocation[p.id]!==allocation[p.id]);
  if(effects(allocation).capacity<cargo)throw new DevelopmentError('Deposit cargo before reducing capacity below the load being carried.');
  if(cost>researchBalance(d))throw new DevelopmentError(`This respec needs ${cost} research. You have ${researchBalance(d)}.`);
  return {allocation,catalogVersion:CATALOG_VERSION,buildRevision:d.buildRevision,revision,effectiveTurn:turn+1,removed,cost,researchAfter:researchBalance(d)-cost,unspent:pointTotal(d)-assignedPoints(allocation),changed,before:effects(d.allocation),after:effects(allocation)};
}
export function queueBuild(d:Development,quote:BuildQuote,requestId:string):BuildReceipt|null {
  if(!quote.changed)return null;
  // Old retries carry stale world revisions; retain the latest receipts without a lifetime cap.
  if(d.receipts.length>=256)d.receipts.splice(0,d.receipts.length-127);
  const receipt:BuildReceipt={requestId,allocation:quote.allocation,cost:quote.cost,buildRevision:d.buildRevision+1,effectiveTurn:quote.effectiveTurn,status:'pending'};
  d.researchSpent+=quote.cost;d.pending=receipt;d.receipts.push(receipt);return receipt;
}
export const MILESTONES = [
  {id:'observe-30',label:'First field notes',metric:'activeTurns' as const,target:30,points:2,research:6},
  {id:'explore-8',label:'Explore eight locations',metric:'visited' as const,target:8,points:2,research:4},
  {id:'observe-60',label:'Sustained observation',metric:'activeTurns' as const,target:60,points:2,research:4},
  {id:'deliver-3',label:'First useful delivery',metric:'delivered' as const,target:3,points:3,research:6},
  {id:'explore-24',label:'Chart the region',metric:'visited' as const,target:24,points:2,research:4},
  {id:'observe-150',label:'Experienced in the field',metric:'activeTurns' as const,target:150,points:2,research:6},
  {id:'deliver-15',label:'Reliable contributor',metric:'delivered' as const,target:15,points:3,research:8},
];
export function awardProgress(d:Development,turn:number,x:number,y:number,deliveredDelta:number):Grant[] {
  d.activeTurns++;d.delivered+=deliveredDelta;const position=`${x},${y}`;if(!d.visited.includes(position))d.visited.push(position);
  const earned:Grant[]=[];
  const grant=(g:Grant)=>{if(!d.grants.some(old=>old.id===g.id)){d.grants.push(g);earned.push(g);}};
  for(const m of MILESTONES)if((m.metric==='visited'?d.visited.length:d[m.metric])>=m.target)grant({id:m.id,turn,label:m.label,points:m.points,research:m.research});
  // Even an ineffective build can earn respec research through server-observed activity.
  if(d.activeTurns%100===0)grant({id:`field-${d.activeTurns/100}`,turn,label:`Field research · ${d.activeTurns} decisions`,points:0,research:5});
  for(const p of LEAVES)if(d.activeTurns>=p.unlockAt&&!d.unlocked.includes(p.id))d.unlocked.push(p.id);
  return earned;
}

export function migrateDevelopment(d:Development):boolean {
  if(d.catalogVersion===CATALOG_VERSION)return false;
  if(d.catalogVersion!=='spark-properties-v1')throw new DevelopmentError('Unsupported property catalog.');
  d.catalogVersion=CATALOG_VERSION;d.allocation={comprehension:0,...d.allocation};
  if(d.pending)d.pending.allocation={comprehension:0,...d.pending.allocation};
  for(const r of d.receipts)r.allocation={comprehension:0,...r.allocation};
  if(!d.unlocked.includes('comprehension'))d.unlocked.push('comprehension');
  return true;
}
