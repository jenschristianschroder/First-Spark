import {effects,researchBalance} from './development.ts';
import {PROJECT_COST,economyEffects,economyLegal,frameWorthMaking,stock} from './economy.ts';
import type {Agent,World} from './types.ts';
import type {NeedsAgent,NeedPlan,NeedGoal,NeedChoice,NeedEpisode,NeedSnapshot,NeedsReport,Technique} from './needs-types.ts';

export const NEED_PLANS:NeedPlan[]=['recover','maintain','fiber','ore','process','frame','station','experiment','settle'];
export const TECHNIQUE_LIMIT=4;
export const EXPERIMENT_RESEARCH=4;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const at=(a:{x:number;y:number},b:{x:number;y:number})=>a.x===b.x&&a.y===b.y;
const round=(n:number)=>Math.round(n*1000)/1000;
const improvementCount=(n:NeedsAgent)=>n.techniques.insulation+n.techniques.transport;
export function freshNeeds():NeedsAgent {
  return {version:'spark-needs-v1',condition:100,techniques:{insulation:0,transport:0},memory:Object.fromEntries(NEED_PLANS.map(p=>[p,{attempts:0,successes:0,value:0,cooldownUntil:0}])) as NeedsAgent['memory'],episode:null,history:[],stats:{turns:0,conditionTotal:0,minimumCondition:100,secureTurns:0,vulnerableTurns:0,deliberateIdle:0,shortageWait:0,repairs:0,experiments:0,researchSpent:0,decisions:0,successfulPlans:0,goals:{survival:0,security:0,prosperity:0},maintenance:stock(),experimentation:stock()}};
}
/** Capability effects only. No skill, recipe policy or learned value is granted at birth. */
export function needsEffects(a:Agent){
  const n=a.economy?.needs;
  return {effort:n?(1+(100-n.condition)/200)*(1-n.techniques.transport*.03):1,wear:n?1-n.techniques.insulation*.1:1};
}
export function needsContext(w:World){
  const e=w.economy!,p=e.project;
  const learners=w.agents.filter(a=>a.economy?.needs&&improvementCount(a.economy.needs)<TECHNIQUE_LIMIT*2);
  const project=e.projectEnabled&&p.completedAt===null;
  const suppliedAlloy=p.materials.alloy+w.agents.reduce((n,a)=>n+(a.economy?.projectCargo?a.economy.inventory.alloy:0),0);
  const alloyTarget=(project?Math.max(0,PROJECT_COST.alloy-suppliedAlloy):0)+Math.min(learners.length,Math.max(1,Math.ceil(w.agents.length/4)))+(e.toolsEnabled?w.agents.filter(a=>frameWorthMaking(w,a)).length:0);
  // Two repairs per participant, plus an explicit project reserve. Surplus has no gathering value.
  const fiberTarget=w.agents.length*4+(project?Math.max(0,PROJECT_COST.fiber-p.materials.fiber):0);
  const oreTarget=Math.max(0,(alloyTarget-e.stock.alloy)*2);
  return {fiberTarget,oreTarget,alloyTarget,fiberDeficit:Math.max(0,fiberTarget-e.stock.fiber),oreDeficit:Math.max(0,oreTarget-e.stock.ore),fiberNodes:w.resources.filter(r=>r.typeId==='fiber'&&r.stock>0),oreNodes:w.resources.filter(r=>r.typeId==='ore'&&r.stock>0)};
}
type Context=ReturnType<typeof needsContext>;
export function needsLegal(w:World,a:Agent):boolean[]{
  if(w.economy?.version!=='spark-economy-v3')return [];
  const n=a.economy?.needs,e=w.economy,home=at(a,w.depot)&&a.cargo===0;
  return [!!n&&home&&n.condition<=70&&e.stock.fiber>=2,
    !!n&&home&&n.condition>=60&&e.stock.fiber>=2+w.agents.length*2&&e.stock.alloy>=1&&!!a.development&&researchBalance(a.development)>=EXPERIMENT_RESEARCH&&improvementCount(n)<TECHNIQUE_LIMIT*2];
}
/** Atomic physical transactions; callers recheck legality against the current shared depot. */
export function needsAction(w:World,a:Agent,action:number):boolean {
  const n=a.economy?.needs,e=w.economy;
  if(!n||!e||!needsLegal(w,a)[action-12])return false;
  if(action===12){
    e.stock.fiber-=2;e.consumed.fiber+=2;n.stats.maintenance.fiber+=2;
    n.condition=Math.min(100,n.condition+40);n.stats.repairs++;
  }else if(action===13){
    const requested=n.episode?.technique;
    const technique:Technique=requested??(n.techniques.insulation<=n.techniques.transport?'insulation':'transport');
    if(n.techniques[technique]>=TECHNIQUE_LIMIT)return false;
    // Experiments cannot spend the last emergency maintenance supplies.
    if(e.stock.fiber<2+w.agents.length*2)return false;
    e.stock.fiber-=2;e.stock.alloy--;e.consumed.fiber+=2;e.consumed.alloy++;
    n.stats.experimentation.fiber+=2;n.stats.experimentation.alloy++;
    a.development!.researchSpent+=EXPERIMENT_RESEARCH;n.stats.researchSpent+=EXPERIMENT_RESEARCH;
    n.techniques[technique]++;n.stats.experiments++;
  }else return false;
  a.energy-=economyEffects(a).actionCost;return true;
}
function snapshot(w:World,a:Agent,c:Context):NeedSnapshot {
  const b=a.economy!,n=b.needs!;
  return {condition:n.condition,energy:a.energy,delivered:a.delivered,processed:b.processed,frames:b.toolsMade,contributions:b.contributions,repairs:n.stats.repairs,improvements:improvementCount(n),recoveries:a.recoveries,fiberDeficit:c.fiberDeficit,oreDeficit:c.oreDeficit};
}
function complete(w:World,a:Agent,success:boolean,outcome:string){
  const n=a.economy!.needs!,ep=n.episode;if(!ep)return;
  const b=ep.before,duration=w.turn-ep.started+1,delivered=a.delivered-b.delivered;
  const usefulDelivered=Math.min(delivered,ep.choice.plan==='ore'?b.oreDeficit:b.fiberDeficit);
  // Credit this participant's measured effects, never other bots' depot contributions.
  const benefit=clamp((n.condition-b.condition)/40)+clamp((a.energy-b.energy)/effects(a.development?.allocation).maxEnergy)+clamp(usefulDelivered/Math.max(1,a.capacity))+(a.economy!.processed>b.processed?.35:0)+(a.economy!.contributions>b.contributions?.25:0)+(a.economy!.toolsMade>b.frames?.4:0)+(improvementCount(n)>b.improvements?.6:0);
  const value=round(Math.max(-1,Math.min(1,benefit-(success?0:.25)-Math.min(.2,duration/1000)-(a.recoveries>b.recoveries?1:0))));
  const m=n.memory[ep.choice.plan];m.attempts++;m.successes+=Number(success);m.value=round(m.value+(value-m.value)/Math.min(20,m.attempts));
  if(!success)m.cooldownUntil=w.turn+30;
  n.stats.decisions++;n.stats.successfulPlans+=Number(success);
  // Keep one recent conservation decision; idle reassessments must not erase useful outcomes.
  if(ep.choice.plan==='settle')n.history=n.history.filter(h=>h.plan!=='settle');
  n.history.push({turn:w.turn,started:ep.started,plan:ep.choice.plan,goal:ep.choice.goal,reason:ep.choice.reason,outcome,benefit:value,success,alternatives:ep.alternatives});
  if(n.history.length>24)n.history.shift();n.episode=null;
}
function move(w:World,a:Agent,target:{x:number;y:number}):number {
  // Known-map path costs account for the actual build. No pretrained movement policy.
  const fx=economyEffects(a);
  const options=[{action:0,x:a.x,y:a.y-1},{action:1,x:a.x+1,y:a.y},{action:2,x:a.x,y:a.y+1},{action:3,x:a.x-1,y:a.y}].filter(p=>p.x>=0&&p.y>=0&&p.x<w.size&&p.y<w.size&&distance(p,target)<distance(a,target));
  options.sort((l,r)=>(w.hazards.some(h=>at(h,l))?Math.max(0,w.config.hazardCost-fx.hazardReduction):0)-(w.hazards.some(h=>at(h,r))?Math.max(0,w.config.hazardCost-fx.hazardReduction):0)||l.action-r.action);
  return options[0]?.action??7;
}
function candidates(w:World,a:Agent,c:Context):NeedChoice[]{
  const n=a.economy!.needs!,b=a.economy!,e=w.economy!,fx=economyEffects(a),energy=a.energy/fx.maxEnergy,choices:NeedChoice[]=[];
  const add=(plan:NeedPlan,goal:NeedGoal,score:number,reason:string)=>{
    const m=n.memory[plan];if(m.cooldownUntil>w.turn&&plan!=='recover'&&plan!=='settle')return;
    const learning=score>0?.12*m.value+.03/Math.sqrt(1+m.attempts):0;
    choices.push({plan,goal,score:round(Math.max(0,score+learning)),reason});
  };
  if(energy<.85||n.condition<40)add('recover','survival',energy<.25||n.condition<30?4:clamp((.85-energy)*1.3)+(n.condition<40?1:0),`Energy ${Math.round(energy*100)}%; condition ${n.condition.toFixed(0)}%. Recover before taking more risks.`);
  if(n.condition<=70&&e.stock.fiber>=2)add('maintain','survival',n.condition<40?3:1.1+(70-n.condition)/60,`Condition ${n.condition.toFixed(0)}%. Two fiber can restore 40 condition.`);
  if(c.fiberDeficit>0&&c.fiberNodes.length)add('fiber','security',.2+.8*clamp(c.fiberDeficit/c.fiberTarget)+(n.condition<50?.5:0),`Shared fiber ${e.stock.fiber}/${c.fiberTarget}: replenish maintenance reserves.`);
  if(c.oreDeficit>0&&c.oreNodes.length)add('ore','prosperity',.2+.65*clamp(c.oreDeficit/Math.max(2,c.oreTarget)),`Shared ore ${e.stock.ore}/${c.oreTarget}: supply useful alloy, rather than stockpile without demand.`);
  if(e.stock.alloy<c.alloyTarget&&e.stock.ore>=2&&e.stock.fiber>w.agents.length*2)add('process','prosperity',.75,`Alloy ${e.stock.alloy}/${c.alloyTarget}; processing enables an available improvement.`);
  if(e.toolsEnabled&&frameWorthMaking(w,a)&&e.stock.alloy>=1&&e.stock.fiber>=w.agents.length*2+2)add('frame','prosperity',.8,`Recent full loads justify two extra cargo spaces for the next 100 gathers.`);
  const p=e.project,projectSupply=Object.keys(PROJECT_COST).some(k=>{const key=k as keyof typeof PROJECT_COST;return p.materials[key]<PROJECT_COST[key]&&e.stock[key]>0;});
  if(e.projectEnabled&&p.completedAt===null&&(b.projectCargo||projectSupply||p.work>0||p.materials.fiber>=8&&p.materials.alloy>=4))add('station','security',.4+Math.min(.45,b.restTurns/40),`A shared station doubles nearby energy recovery; ${b.restTurns} rest turns have been observed.`);
  if(improvementCount(n)<TECHNIQUE_LIMIT*2&&n.condition>=65&&energy>=.5&&e.stock.fiber>=w.agents.length*2+2&&e.stock.alloy>=1&&a.development&&researchBalance(a.development)>=EXPERIMENT_RESEARCH)add('experiment','prosperity',.85,`Invest 2 fiber, 1 alloy and 4 research to reduce future wear or travel effort.`);
  add('settle','security',.06,c.fiberDeficit===0?'Maintenance reserves are sufficient. Conserve energy instead of accumulating surplus.':'No useful affordable work is available. Stay safe while supplies replenish.');
  // Deterministic tie order; build capabilities and recorded outcomes change rankings.
  return choices.sort((l,r)=>r.score-l.score||NEED_PLANS.indexOf(l.plan)-NEED_PLANS.indexOf(r.plan));
}
function act(w:World,a:Agent,ep:NeedEpisode,c:Context):number {
  const b=a.economy!,n=b.needs!,e=w.economy!,plan=ep.choice.plan,home=at(a,w.depot),p=e.project;
  if(plan==='recover')return n.condition<40&&!home?move(w,a,w.depot):6;
  if(plan==='settle')return home?(a.energy<economyEffects(a).maxEnergy?6:7):move(w,a,w.depot);
  // Deliver or return reserved construction cargo before changing use of that inventory.
  if(b.projectCargo&&a.cargo>0){if(p.completedAt===null)return at(a,p)?11:move(w,a,p);return home?5:move(w,a,w.depot);}
  if(plan==='fiber'||plan==='ore'){
    const deficit=plan==='fiber'?c.fiberDeficit:c.oreDeficit,nodes=plan==='fiber'?c.fiberNodes:c.oreNodes;
    if(a.cargo>0&&(b.returningCargo||a.cargo>=a.capacity||!nodes.some(r=>at(a,r))||deficit<=0)){b.returningCargo=true;return home?5:move(w,a,w.depot);}
    if(!nodes.length||deficit<=0)return home?7:move(w,a,w.depot);
    let target=nodes.find(r=>r.id===b.targetResource);
    if(!target){
      const index=Number(a.id.split('-')[1])||1;
      target=[...nodes].sort((l,r)=>distance(a,l)-distance(a,r)+(((Number(l.id.split('-')[1])+index)%5)-((Number(r.id.split('-')[1])+index)%5))*.3||l.id.localeCompare(r.id))[0];
      b.targetResource=target.id;
    }
    return at(a,target)?4:move(w,a,target);
  }
  if(a.cargo>0)return home?5:move(w,a,w.depot);
  if(plan==='station'){
    if(p.completedAt!==null)return home?7:move(w,a,w.depot);
    if(p.materials.fiber>=PROJECT_COST.fiber&&p.materials.alloy>=PROJECT_COST.alloy)return at(a,p)?11:move(w,a,p);
    return home?(economyLegal(w,a)[2]?10:7):move(w,a,w.depot);
  }
  if(!home)return move(w,a,w.depot);
  const action={maintain:12,process:8,frame:9,experiment:13}[plan];
  return action!==undefined&&economyLegal(w,a)[action-8]?action:7;
}
export function chooseNeedsAction(w:World,a:Agent,c:Context):number {
  const n=a.economy!.needs!,fx=economyEffects(a);
  if(n.episode&&n.episode.choice.plan!=='recover'&&(a.energy<Math.max(12,fx.maxEnergy*.2)||n.condition<25))complete(w,a,false,'Interrupted to protect energy or condition.');
  if(n.episode&&w.turn-n.episode.started>=160)complete(w,a,false,'Replanned after 160 turns without completing this attempt.');
  if(n.episode&&n.episode.choice.plan==='settle'&&(n.condition<=70||a.energy<fx.maxEnergy*.5||c.fiberDeficit>0&&c.fiberNodes.length>0||c.oreDeficit>0&&c.oreNodes.length>0))complete(w,a,true,'Conditions changed; reconsidering available work.');
  if(!n.episode){
    const options=candidates(w,a,c),choice=options[0];
    n.episode={choice,alternatives:options.slice(1,4),started:w.turn,before:snapshot(w,a,c)};
    if(choice.plan==='experiment')n.episode.technique=n.techniques.insulation>=TECHNIQUE_LIMIT?'transport':n.techniques.transport>=TECHNIQUE_LIMIT?'insulation':n.techniques.insulation<=n.techniques.transport?'insulation':'transport';
  }
  a.economy!.reason=n.episode.choice.reason;
  return act(w,a,n.episode,c);
}
export function needsAfterTurn(w:World){
  if(w.economy?.version!=='spark-economy-v3')return;
  for(const a of w.agents){
    const b=a.economy!,n=b.needs;if(!n)continue;
    const home=at(a,w.depot),working=!a.recovery&&a.lastAction!==null&&a.lastAction!==6&&a.lastAction!==7;
    // Materials preserve effectiveness. A safe refuge prevents irreversible neglect spirals.
    const wear=(.006+(working?.015:0))*(1-n.techniques.insulation*.1);
    n.condition=Math.max(0,n.condition-wear);
    if(a.lastAction===6&&home&&n.condition<40)n.condition=Math.min(40,n.condition+.08);
    if(!a.recovery&&a.lastAction!==null&&a.lastAction<4&&w.hazards.some(h=>at(h,a)))n.condition=Math.max(0,n.condition-Math.max(0,w.config.hazardCost-economyEffects(a).hazardReduction)*.03);
    n.condition=round(n.condition);
    const s=n.stats;s.turns++;s.conditionTotal+=n.condition;s.minimumCondition=Math.min(s.minimumCondition,n.condition);
    if(n.condition>=65&&a.energy>=economyEffects(a).maxEnergy*.25&&w.economy.stock.fiber>=w.agents.length*2)s.secureTurns++;
    if(n.condition<30||a.recovery>0)s.vulnerableTurns++;
    const ep=n.episode;if(!ep)continue;
    s.goals[ep.choice.goal]++;
    if(ep.choice.plan==='settle'&&(a.lastAction===6||a.lastAction===7)){
      if(w.economy.stock.fiber>=w.agents.length*2)s.deliberateIdle++;else s.shortageWait++;
    }else if(a.lastAction===7)s.shortageWait++;
    const before=ep.before,plan=ep.choice.plan;
    if(a.recoveries>before.recoveries){complete(w,a,false,'Energy was exhausted; temporary recovery was required.');continue;}
    if(plan==='maintain'&&s.repairs>before.repairs)complete(w,a,true,`Used 2 fiber; condition rose from ${before.condition.toFixed(0)}% to ${n.condition.toFixed(0)}%.`);
    else if(plan==='experiment'&&improvementCount(n)>before.improvements)complete(w,a,true,`${ep.technique==='insulation'?'Insulation reduces condition wear by':'Transport reduces action energy by'} ${n.techniques[ep.technique!]*(ep.technique==='insulation'?10:3)}%. Paid 2 fiber, 1 alloy and 4 research.`);
    else if((plan==='fiber'||plan==='ore')&&a.delivered>before.delivered)complete(w,a,true,`Delivered ${a.delivered-before.delivered} gathered units to shared reserves.`);
    else if(plan==='process'&&b.processed>before.processed)complete(w,a,true,'Consumed 2 ore and 1 fiber; produced 1 alloy.');
    else if(plan==='frame'&&b.toolsMade>before.frames)complete(w,a,true,'Made a frame: +2 capacity for 100 successful gathers.');
    else if(plan==='station'&&b.contributions>before.contributions)complete(w,a,true,`Contributed ${b.contributions-before.contributions} materials or work to the shared station.`);
    else if(plan==='recover'&&a.energy>=economyEffects(a).maxEnergy*.85&&n.condition>=39.9)complete(w,a,true,`Recovered to ${a.energy.toFixed(0)} energy and ${n.condition.toFixed(0)}% condition.`);
    else if(plan==='settle'&&w.turn-ep.started>=30)complete(w,a,true,'Conserved energy and supplies; ready to reassess needs.');
    else if(a.lastAction===7&&plan!=='settle')complete(w,a,false,'Required supplies or opportunity were unavailable; will reconsider other options.');
  }
}
export function needsReport(w:World):NeedsReport|undefined {
  const agents=w.agents.filter(a=>a.economy?.needs);if(!agents.length)return undefined;
  const sum=(f:(n:NeedsAgent)=>number)=>agents.reduce((v,a)=>v+f(a.economy!.needs!),0),turns=sum(n=>n.stats.turns)||1;
  const used=(key:'maintenance'|'experimentation')=>({fiber:sum(n=>n.stats[key].fiber),ore:sum(n=>n.stats[key].ore),alloy:sum(n=>n.stats[key].alloy)});
  return {version:'spark-needs-v1',detail:'full',meanCondition:sum(n=>n.stats.conditionTotal)/turns,minimumCondition:Math.min(...agents.map(a=>a.economy!.needs!.stats.minimumCondition)),secureFraction:sum(n=>n.stats.secureTurns)/turns,vulnerableFraction:sum(n=>n.stats.vulnerableTurns)/turns,deliberateIdleFraction:sum(n=>n.stats.deliberateIdle)/turns,shortageWaitFraction:sum(n=>n.stats.shortageWait)/turns,repairs:sum(n=>n.stats.repairs),experiments:sum(n=>n.stats.experiments),researchSpent:sum(n=>n.stats.researchSpent),decisions:sum(n=>n.stats.decisions),successfulPlans:sum(n=>n.stats.successfulPlans),maintenance:used('maintenance'),experimentation:used('experimentation'),goals:{survival:sum(n=>n.stats.goals.survival),security:sum(n=>n.stats.goals.security),prosperity:sum(n=>n.stats.goals.prosperity)},agents:agents.map(a=>{const n=a.economy!.needs!;return {id:a.id,condition:n.condition,techniques:{...n.techniques},decisions:n.stats.decisions,secureFraction:n.stats.secureTurns/Math.max(1,n.stats.turns),goal:n.episode?.choice.goal??null,memory:structuredClone(n.memory),history:n.history.slice(-4).map(h=>({...structuredClone(h),alternatives:[]}))};})};
}
