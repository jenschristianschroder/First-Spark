import {effects,researchBalance} from './development.ts';
import type {Agent,World,ResourceType,GameEvent} from './types.ts';
import type {Material,Stock,EconomyAgent} from './lab-types.ts';

export const MATERIALS:Material[]=['fiber','ore','alloy'];
export const RESOURCE_TYPES:ResourceType[]=[
  {id:'fiber',name:'Fiber',code:'F',shape:'circle',tone:'green'},
  {id:'ore',name:'Ore',code:'O',shape:'hexagon',tone:'slate'},
  {id:'alloy',name:'Alloy',code:'A',shape:'square',tone:'blue'},
];
export const PROJECT_COST:Stock={fiber:8,ore:0,alloy:4};
export const PROJECT_WORK=12;
export const ECONOMY_ACTIONS=['Move north','Move east','Move south','Move west','Gather','Deposit','Rest','Wait','Process alloy','Make carrying frame','Collect building supplies','Contribute to field station'];
export const stock=():Stock=>({fiber:0,ore:0,alloy:0});
export const total=(s:Stock)=>MATERIALS.reduce((n,k)=>n+s[k],0);
export function agentEconomy(controller:EconomyAgent['controller'],role:EconomyAgent['role'],profile:string):EconomyAgent {
  return {controller,role,profile,inventory:stock(),deliveries:stock(),contributions:0,processed:0,toolLife:0,toolsMade:0,waitTurns:0,restTurns:0,firstDelivery:null,firstRespec:null,reason:'Ready.'};
}
const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const at=(a:{x:number;y:number},b:{x:number;y:number})=>distance(a,b)===0;
type Emit=(w:World,text:string,kind?:GameEvent['kind'],agentId?:string)=>void;
export function economyEffects(a:Agent){const e=effects(a.development?.allocation);return {...e,capacity:e.capacity+(a.economy?.toolLife?2:0)};}
export function projectFunded(w:World){return MATERIALS.every(k=>w.economy!.project.materials[k]>=PROJECT_COST[k]);}
function supplyNeeds(w:World):Stock {
  const e=w.economy!,n=stock();for(const k of MATERIALS)n[k]=Math.max(0,PROJECT_COST[k]-e.project.materials[k]-w.agents.reduce((sum,a)=>sum+(a.economy?.projectCargo?a.economy.inventory[k]:0),0));return n;
}
export function economyLegal(w:World,a:Agent):boolean[]{
  if(!w.economy||!a.economy)return [];
  const e=w.economy,p=e.project,b=a.economy,home=at(a,w.depot),needs=home&&e.projectEnabled&&p.completedAt===null?supplyNeeds(w):stock();
  return [home&&a.cargo===0&&e.stock.ore>=2&&e.stock.fiber>=1,
    home&&e.toolsEnabled&&b.toolLife===0&&e.stock.alloy>=1&&e.stock.fiber>=2,
    home&&e.projectEnabled&&p.completedAt===null&&a.cargo<a.capacity&&MATERIALS.some(k=>needs[k]>0&&e.stock[k]>0),
    e.projectEnabled&&p.completedAt===null&&at(a,p)&&(projectFunded(w)||MATERIALS.some(k=>b.inventory[k]>0&&p.materials[k]<PROJECT_COST[k]))];
}
export function economyGather(w:World,a:Agent,typeId?:string){
  const e=a.economy;if(!e)return;const kind=typeId as Material;e.inventory[kind]++;if(e.toolLife>0)e.toolLife--;
}
export function economyDeposit(w:World,a:Agent):number{
  if(!w.economy||!a.economy)return a.cargo;
  const b=a.economy,credited=b.projectCargo?0:a.cargo;
  for(const k of MATERIALS){w.economy.stock[k]+=b.inventory[k];if(!b.projectCargo)b.deliveries[k]+=b.inventory[k];b.inventory[k]=0;}
  b.projectCargo=false;b.targetResource=undefined;if(credited>0&&b.firstDelivery===null)b.firstDelivery=w.turn;return credited;
}
export function economyLoseCargo(w:World,a:Agent){if(!w.economy||!a.economy)return;for(const k of MATERIALS){w.economy.lost[k]+=a.economy.inventory[k];a.economy.inventory[k]=0;}a.economy.projectCargo=false;}
export function economyRest(w:World,a:Agent){const e=w.economy;return e?.project.active&&distance(a,e.project)<=4?10:5;}
export function economyRegenerate(w:World){
  for(const r of w.resources){if(w.economy&&r.typeId!=='fiber')continue;const delta=Math.min(1,20-r.stock);r.stock+=delta;if(w.economy)w.economy.regenerated.fiber+=delta;}
}
export function economyBeforeTurn(w:World,emit:Emit){
  const e=w.economy;if(!e)return;
  for(const a of w.agents)a.capacity=economyEffects(a).capacity;
  const p=e.project;if(p.completedAt!==null){
    if(w.turn>=p.nextMaintenance){
      if(e.stock.fiber>=1){e.stock.fiber--;e.consumed.fiber++;p.active=true;p.maintenancePaid++;p.nextMaintenance=w.turn+e.maintenanceInterval;}
      else {if(p.active)emit(w,'Field station paused: one fiber is needed for upkeep.');p.active=false;}
    }
    if(p.active)p.uptime++;
  }
}
export function economyAction(w:World,a:Agent,action:number,emit:Emit){
  const e=w.economy,b=a.economy;if(!e||!b)return;const p=e.project;
  // Concurrent intents are revalidated against shared stock before each transaction.
  if(action>=8&&!economyLegal(w,a)[action-8]){b.reason='Another bot used the available supplies.';b.waitTurns++;return;}
  if(action===8){e.stock.ore-=2;e.stock.fiber--;e.consumed.ore+=2;e.consumed.fiber++;e.stock.alloy++;e.produced.alloy++;b.processed++;a.energy-=economyEffects(a).actionCost;}
  if(action===9){e.stock.alloy--;e.stock.fiber-=2;e.consumed.alloy++;e.consumed.fiber+=2;b.toolLife=100;b.toolsMade++;a.capacity=economyEffects(a).capacity;a.energy-=economyEffects(a).actionCost;emit(w,`${a.id} made a carrying frame: +2 cargo spaces for 100 successful gathers.`,'action',a.id);}
  if(action===10){const needs=supplyNeeds(w);for(const k of MATERIALS){const n=Math.min(needs[k],e.stock[k],a.capacity-a.cargo);e.stock[k]-=n;b.inventory[k]+=n;a.cargo+=n;}b.projectCargo=true;a.energy-=economyEffects(a).actionCost;}
  if(action===11){
    let contribution=0;
    for(const k of MATERIALS){const n=Math.min(b.inventory[k],PROJECT_COST[k]-p.materials[k]);b.inventory[k]-=n;p.materials[k]+=n;a.cargo-=n;contribution+=n;}
    if(projectFunded(w)){p.work++;contribution++;}b.contributions+=contribution;p.contributors[a.id]=(p.contributors[a.id]||0)+contribution;a.energy-=economyEffects(a).actionCost;
    if(a.cargo===0)b.projectCargo=false;
    if(p.work>=PROJECT_WORK){
      p.completedAt=w.turn;p.active=true;p.nextMaintenance=w.turn+e.maintenanceInterval;
      for(const contributor of w.agents)if(p.contributors[contributor.id]&&contributor.development&&!contributor.development.grants.some(g=>g.id==='field-station'))contributor.development.grants.push({id:'field-station',turn:w.turn,label:'Field station contribution',points:2,research:6});
      emit(w,'Field station completed. Rest within four tiles now restores 10 energy. Upkeep: one fiber per 120 turns.','progress');
    }
  }
}
export function economyAfterTurn(w:World){
  if(!w.economy)return;
  for(const a of w.agents){const b=a.economy!;if(!a.recovery&&(a.lastAction===null||a.lastAction===7))b.waitTurns++;if(a.lastAction===6)b.restTurns++;
    if(b.firstRespec===null&&a.development&&researchBalance(a.development)>=3)b.firstRespec=w.turn;
  }
}
export function remainingResources(w:World){const s=stock();for(const r of w.resources)s[r.typeId as Material]+=r.stock;return s;}
export function conservation(w:World):Stock{
  const e=w.economy!,delta=stock(),remaining=remainingResources(w);
  for(const k of MATERIALS){const carried=w.agents.reduce((n,a)=>n+a.economy!.inventory[k],0);delta[k]=e.initial[k]+e.regenerated[k]+e.produced[k]-e.consumed[k]-e.lost[k]-remaining[k]-e.stock[k]-e.project.materials[k]-carried;}return delta;
}

// A transparent reference controller for synthetic participants. Never used for Spark.
export function chooseBotAction(w:World,a:Agent):number {
  const b=a.economy!,e=w.economy!,p=e.project,fx=economyEffects(a),home=at(a,w.depot),needs=home&&e.projectEnabled&&p.completedAt===null?supplyNeeds(w):stock();
  const choose=(action:number,reason:string)=>{b.reason=reason;return action;};
  const move=(target:{x:number;y:number},reason:string)=>{
    const options=[{action:0,x:a.x,y:a.y-1},{action:1,x:a.x+1,y:a.y},{action:2,x:a.x,y:a.y+1},{action:3,x:a.x-1,y:a.y}]
      .filter(n=>n.x>=0&&n.y>=0&&n.x<w.size&&n.y<w.size&&distance(n,target)<distance(a,target))
      .sort((l,r)=>Number(w.hazards.some(h=>at(h,l)))-Number(w.hazards.some(h=>at(h,r)))||l.action-r.action);
    return choose(options[0]?.action??7,reason);
  };
  if(a.energy<Math.max(12,fx.maxEnergy*.3))return choose(6,'Resting to retain an energy reserve.');
  if(b.projectCargo&&a.cargo>0&&p.completedAt===null)return at(a,p)?choose(11,'Delivering supplies and building the field station.'):move(p,'Transporting building supplies.');
  if(a.cargo>=a.capacity||(a.cargo>0&&!w.resources.some(r=>r.stock>0)))return home?choose(5,'Depositing gathered materials.'):move(w.depot,'Returning a full load.');
  if(a.cargo>0&&home)return choose(5,'Depositing gathered materials.');
  if(e.projectEnabled&&p.completedAt===null&&projectFunded(w))return at(a,p)?choose(11,'Contributing construction work.'):move(p,'Going to the funded construction project.');
  const reserveAlloy=e.projectEnabled&&p.completedAt===null?Math.max(0,PROJECT_COST.alloy-p.materials.alloy):0;
  if(home&&b.toolLife===0&&e.toolsEnabled&&e.stock.alloy>reserveAlloy&&e.stock.fiber>=4)return choose(9,'Making a carrying frame from shared supplies.');
  if(home&&a.cargo===0){
    if(e.projectEnabled&&p.completedAt===null&&MATERIALS.some(k=>needs[k]>0&&e.stock[k]>0)&&(b.role==='builder'||b.role==='generalist'||e.stock.alloy>=reserveAlloy))return choose(10,'Collecting supplies needed by the shared project.');
    const toolDemand=e.toolsEnabled?w.agents.filter(other=>!other.economy!.toolLife).length:0;
    if(e.stock.ore>=2&&e.stock.fiber>=1&&e.stock.alloy<reserveAlloy+toolDemand+1)return choose(8,'Processing two ore and one fiber into one alloy.');
  }
  // Small partial loads return when no local stock remains. Work roles are preferences;
  // a processor/builder can gather missing inputs rather than wait indefinitely.
  if(a.cargo>0&&!w.resources.some(r=>at(r,a)&&r.stock>0))return move(w.depot,'Returning gathered materials.');
  const oreDemand=e.stock.alloy<reserveAlloy+(e.toolsEnabled?Math.ceil(w.agents.length/2):0);
  const preferred:Material=(e.stock.fiber<3||!oreDemand)?'fiber':b.role==='processor'?'ore':b.role==='gatherer'?(Number(a.id.split('-')[1])%2?'fiber':'ore'):e.stock.ore<2?'ore':'fiber';
  let target=w.resources.find(r=>r.id===b.targetResource&&r.stock>0);
  if(!target){
    const stocked=w.resources.filter(r=>r.stock>0),pool=stocked.filter(r=>r.typeId===preferred),candidates=pool.length?pool:stocked,index=Number(a.id.split('-')[1])||1;
    const scores=new Map(candidates.map(node=>[node.id,distance(a,node)+w.agents.filter(other=>other.id!==a.id&&at(other,node)).length*2+((Number(node.id.split('-')[1])+index)%5)*.1]));
    candidates.sort((l,r)=>scores.get(l.id)!-scores.get(r.id)!||l.id.localeCompare(r.id));target=candidates[0];
  }
  if(!target)return choose(7,'Waiting for renewable fiber; finite ore may be exhausted.');
  b.targetResource=target.id;
  if(at(a,target))return choose(4,`Gathering ${target.typeId}.`);
  return move(target,`Seeking ${target.typeId}.`);
}
