import {createInstructions} from './briefing.ts';
import {activateBriefing,decideGoal,finishGoal} from './instruction-controller.ts';
import type {Transition} from '../public/goal-policy.mjs';
import {awardLifetimeProgress,recoveryResearch} from './lifetime-progression.ts';
import {reviewBotBuild} from './bot-development.ts';
import {effects,awardProgress,createDevelopment} from './development.ts';
import type {Development} from './development.ts';
import { chooseAction, random } from '../public/policy.mjs';
import type {Agent,Config,World,Model,GameEvent} from './types.ts';
import {chooseNeedsAction,needsContext} from './needs.ts';
import {economyEffects,economyLegal,economyBeforeTurn,economyAfterTurn,economyRegenerate,economyGather,economyDeposit,economyLoseCargo,economyRest,economyAction,chooseBotAction,alloyDemand} from './economy.ts';
export const RULES_VERSION='spark-grid-v5';
export const EVENT_HISTORY_LIMIT=500;
export const DEFAULT_CONFIG:Config={hazardCost:10,regeneration:60};
export function validateConfig(value:unknown):Config {
  const c=value as Config;
  if(!c || !Number.isInteger(c.hazardCost)||c.hazardCost<0||c.hazardCost>25||!Number.isInteger(c.regeneration)||c.regeneration<10||c.regeneration>600) throw new Error('Hazard cost must be 0–25 and regeneration 10–600 turns.');
  return {hazardCost:c.hazardCost,regeneration:c.regeneration};
}
export function createWorld(seed=42,count=1,size=12,config=DEFAULT_CONFIG):World {
  const rng=random(seed), depot={x:Math.floor(size/2)-1,y:Math.floor(size/2)+1};
  const resources=[] as World['resources'],hazards=[] as World['hazards'];
  const occupied=new Set([`${depot.x},${depot.y}`]);
  const place=()=>{let p; do {p={x:1+Math.floor(rng()*(size-2)),y:1+Math.floor(rng()*(size-2))};}while(occupied.has(`${p.x},${p.y}`));occupied.add(`${p.x},${p.y}`);return p;};
  const first={x:depot.x+2,y:depot.y};occupied.add(`${first.x},${first.y}`);
  resources.push({id:'resource-1',...first,stock:20});
  while(resources.length<(size===12?4:24)) resources.push({id:`resource-${resources.length+1}`,...place(),stock:20});
  while(hazards.length<(size===12?4:16)) {const p=place();if(Math.abs(p.x-depot.x)+Math.abs(p.y-depot.y)>2) hazards.push(p);}
  return {seed,size,turn:0,depot,resources,hazards,agents:Array.from({length:count},(_,i)=>({id:`agent-${i+1}`,...depot,energy:100,cargo:0,capacity:3,recovery:0,delivered:0,recoveries:0,lastAction:null})),config:{...config},events:[{id:'start',turn:0,text:'World ready.',kind:'system'}],decisions:0,invalidActions:0,nextRegeneration:config.regeneration,eventSequence:0};
}
export function enableDevelopment(w:World,scope:Development['scope']='sandbox',snapshot?:Development) {
  w.rulesVersion=RULES_VERSION;
  for(const a of w.agents){a.development=snapshot?structuredClone(snapshot):createDevelopment(scope);a.development.scope=scope;a.development.pending=null;a.instructions=createInstructions();const e=effects(a.development.allocation);a.capacity=e.capacity;a.energy=Math.min(a.energy,e.maxEnergy);}
  return w;
}
export function agentEffects(a:Agent) { return a.economy?economyEffects(a):a.development?effects(a.development.allocation):{...effects(),capacity:a.capacity}; }
export function legalActions(w:World,a:Agent):boolean[] {
  if(a.recovery>0) return [false,false,false,false,false,false,false,true,...(w.economy?Array(w.economy.version==='spark-economy-v3'?6:4).fill(false):[])];
  return [a.y>0,a.x<w.size-1,a.y<w.size-1,a.x>0,a.cargo<a.capacity&&w.resources.some(r=>r.x===a.x&&r.y===a.y&&r.stock>0),a.cargo>0&&a.x===w.depot.x&&a.y===w.depot.y,true,true,...economyLegal(w,a)];
}
export function observe(w:World,a:Agent):number[] {
  const scale=w.size-1, nearby=w.resources.filter(r=>r.stock>0).sort((r,s)=>(Math.abs(r.x-a.x)+Math.abs(r.y-a.y))-(Math.abs(s.x-a.x)+Math.abs(s.y-a.y))||r.id.localeCompare(s.id)).slice(0,3);
  const input=[a.energy/agentEffects(a).maxEnergy,a.cargo/a.capacity,a.capacity/(a.development?13:5),a.x/scale,a.y/scale,a.recovery/10,a.capacity>3?1:0,(w.depot.x-a.x)/scale,(w.depot.y-a.y)/scale,a.x===w.depot.x&&a.y===w.depot.y?1:0];
  for(let i=0;i<3;i++) {const r=nearby[i];input.push(...(r?[(r.x-a.x)/scale,(r.y-a.y)/scale,r.stock/20,1]:[0,0,0,0]));}
  const neighbors=[[a.x,a.y-1],[a.x+1,a.y],[a.x,a.y+1],[a.x-1,a.y]];
  input.push(...neighbors.map(([x,y])=>w.hazards.some(h=>h.x===x&&h.y===y)?1:0));
  input.push(...neighbors.map(([x,y])=>x<0||y<0||x>=w.size||y>=w.size?1:0));
  input.push(w.agents.filter(b=>b.x===a.x&&b.y===a.y).length/100,...legalActions(w,a).map(Number));
  return input;
}
const actionNames=['Moved north','Moved east','Moved south','Moved west','Gathered a resource','Returned cargo to the depot','Rested','Waited'];
export function addEvent(w:World,text:string,kind:GameEvent['kind']='system',agentId?:string,diagnostic?:GameEvent['diagnostic']) {
  w.events.push({id:`${w.turn}-${++w.eventSequence}`,turn:w.turn,text,kind,...(agentId?{agentId}:{}),...(diagnostic?{diagnostic:structuredClone(diagnostic)}:{})});
  if(w.events.length>EVENT_HISTORY_LIMIT) w.events.splice(0,w.events.length-EVENT_HISTORY_LIMIT);
}
export function stepWorld(w:World,model:Model,manual?:number,experience?:Transition[]):void {
  w.turn++;
  const legacy=w.lab?.version==='spark-lab-v1';
  if(!legacy&&w.rulesVersion)w.rulesVersion=w.economy?(w.economy.version==='spark-economy-v3'?'spark-grid-v5+economy-v3':'spark-grid-v5+economy-v2'):RULES_VERSION;
  economyBeforeTurn(w,addEvent);
  for(const a of w.agents){const d=a.development;if(d?.pending&&d.pending.effectiveTurn<=w.turn){const pending=d.pending;d.allocation=pending.allocation;d.buildRevision=pending.buildRevision;const receipt=d.receipts.find(r=>r.requestId===pending.requestId);if(receipt)receipt.status='active';d.pending=null;const e=agentEffects(a);a.capacity=e.capacity;a.energy=Math.min(a.energy,e.maxEnergy);if(a.id==='agent-1')addEvent(w,`Build ${d.buildRevision} is active.`);}}

  for(const a of w.agents){activateBriefing(w,a);if(!legacy)reviewBotBuild(w,a);}
  const before=w.hazards.length;
  w.hazards=w.hazards.filter(h=>h.expiresAt===undefined||h.expiresAt>w.turn);
  if(w.hazards.length<before)addEvent(w,'A temporary world-AI hazard expired.');
  if(w.turn>=w.nextRegeneration){economyRegenerate(w);w.nextRegeneration=w.turn+w.config.regeneration;}
  const recovering=new Set<string>();
  for(const a of w.agents) if(a.recovery>0) {recovering.add(a.id);a.recovery--;if(a.recovery===0){a.x=w.depot.x;a.y=w.depot.y;a.energy=agentEffects(a).maxEnergy;addEvent(w,'Agent recovered at the depot.','recovery',a.id);}else recovering.add(a.id);}
  const deliveredBefore=new Map(w.agents.map(a=>[a.id,a.delivered]));
  const gathered=new Map<string,number>();
  // Selection intents share one snapshot; transaction application still revalidates demand.
  const sharedAlloyDemand=w.economy?.version==='spark-economy-v2'?alloyDemand(w):undefined;
  const needs=w.economy?.version==='spark-economy-v3'?needsContext(w):null;
  const selections=w.agents.filter(a=>!recovering.has(a.id)).flatMap(a=>{
    if(a.economy?.controller==='needs-bot')return [{a,decision:null,action:chooseNeedsAction(w,a,needs!)}];
    if(a.economy?.controller==='reference-bot')return [{a,decision:null,action:chooseBotAction(w,a,sharedAlloyDemand)}];
    const wasIdle=a.instructions?.memory.lastDecision?.selection==='idle',decision=a.instructions?decideGoal(w,a,legalActions(w,a).slice(0,8),!!experience):null,override=a.id==='agent-1'&&manual!==undefined;
    if(a.instructions&&!decision&&!override){a.lastAction=null;if(a.id==='agent-1'&&!wasIdle)addEvent(w,a.instructions.memory.message,'system',a.id,a.instructions.memory.lastDecision);return [];}
    const action=override?manual:a.instructions?decision!.action:chooseAction(model,observe(w,a),legalActions(w,a));
    if(override){if(decision)decision.action=action;if(a.instructions?.memory.lastDecision)Object.assign(a.instructions.memory.lastDecision,{action,selection:'manual',reason:'Action supplied by a test controller.'});}
    return [{a,decision,action}];
  });
  for(const s of selections) {w.decisions++;if(!legalActions(w,s.a)[s.action]){s.action=7;if(s.decision)s.decision.action=7;if(s.a.instructions?.memory.lastDecision)Object.assign(s.a.instructions.memory.lastDecision,{action:7,reason:'Invalid action resolved as Wait.'});w.invalidActions++;addEvent(w,'Invalid action resolved as wait.','system',s.a.id);} s.a.lastAction=s.action;}
  for(const {a,action} of selections) if(action<4) {
    if(action===0)a.y--;if(action===1)a.x++;if(action===2)a.y++;if(action===3)a.x--;
    if(a.economy?.activity)a.economy.activity.moves++;
    a.energy-=agentEffects(a).actionCost+(w.hazards.some(h=>h.x===a.x&&h.y===a.y)?Math.max(0,w.config.hazardCost-agentEffects(a).hazardReduction):0);
  }
  for(const r of w.resources) {
    const gatherers=selections.filter(s=>s.action===4&&s.a.x===r.x&&s.a.y===r.y).sort((a,b)=>a.a.id.localeCompare(b.a.id));
    const rng=random(w.seed+w.turn*65537+Number(r.id.split('-')[1]));
    for(let i=gatherers.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[gatherers[i],gatherers[j]]=[gatherers[j],gatherers[i]];}
    for(const {a} of gatherers){a.energy-=agentEffects(a).actionCost;if(r.stock>0){a.cargo++;r.stock--;gathered.set(a.id,(gathered.get(a.id)||0)+1);economyGather(w,a,r.typeId);}else addEvent(w,'Gather failed: another agent used the remaining stock.','action',a.id);}
  }
  // Rotate shared transactions in needs worlds so one identifier cannot always spend first.
  const offset=needs&&selections.length?w.turn%selections.length:0;
  const transactions=offset?[...selections.slice(offset),...selections.slice(0,offset)]:selections;
  for(const {a,action,decision} of transactions) {
    const delivery=action===5?economyDeposit(w,a):0;
    if(action===5){a.delivered+=delivery;a.cargo=0;a.energy-=agentEffects(a).actionCost;}
    if(action===6)a.energy=Math.min(agentEffects(a).maxEnergy,a.energy+economyRest(w,a));
    const workBefore=a.economy?a.economy.processed+a.economy.toolsMade+a.economy.contributions:0;
    if(action>=8)economyAction(w,a,action,addEvent);
    const work=a.economy?a.economy.processed+a.economy.toolsMade+a.economy.contributions-workBefore:0;
    if(a.energy<=0){a.energy=0;economyLoseCargo(w,a);a.cargo=0;a.recovery=agentEffects(a).recoveryTurns;a.recoveries++;addEvent(w,`Energy depleted. Recovering for ${a.recovery} turns.`,'recovery',a.id);}
    a.energy=Math.round(a.energy*100)/100;
    if(a.development){const delta=a.delivered-(deliveredBefore.get(a.id)??a.delivered),prior=a.development.growth?.productiveActions||0;const earned=legacy?awardProgress(a.development,w.turn,a.x,a.y,delta):awardLifetimeProgress(a.development,w.turn,a.x,a.y,delta,{action,gathered:gathered.get(a.id)||0,work});if(a.economy?.activity)a.economy.activity.productive+=(a.development.growth?.productiveActions||0)-prior;if(a.id==='agent-1')for(const g of earned)addEvent(w,`${g.label}: +${g.points} points, +${g.research} research.`,'progress',a.id);}
    if(decision){const transition=finishGoal(w,a,decision,legalActions(w,a).slice(0,8));if(experience)experience.push(transition);}
    if(action===5)addEvent(w,`Delivered ${delivery} resource${delivery===1?'':'s'} to the depot.`,'delivery',a.id,a.instructions?.memory.lastDecision);
    else if(a.id==='agent-1')addEvent(w,(actionNames[action]||a.economy?.reason||'Worked')+'.','action',a.id,a.economy&&a.economy.controller!=='player-policy'?undefined:a.instructions?.memory.lastDecision);
  }
  if(!legacy&&!experience&&!w.practice)for(const a of w.agents)if(a.development&&(a.economy&&a.economy.controller!=='player-policy'||a.instructions?.active&&!['complete','stuck'].includes(a.instructions.memory.status))){const g=recoveryResearch(a.development,w.turn);if(g&&a.id==='agent-1')addEvent(w,`${g.label}: +${g.research} research.`,'progress',a.id);}
  economyAfterTurn(w);
}
export function evaluate(model:Model,seeds:number[],turns=300) {
  let successes=0,delivered=0,recoveries=0;
  for(const seed of seeds){const w=createWorld(seed);for(let i=0;i<turns;i++)stepWorld(w,model);const a=w.agents[0];if(a.delivered>=3&&a.recoveries===0)successes++;delivered+=a.delivered;recoveries+=a.recoveries;}
  return {successes,delivered,recoveries};
}
