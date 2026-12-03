import * as legacy from './instruction-controller-v1.ts';
import {selectGoalAction} from '../public/goal-policy.mjs';
import type {Transition} from '../public/goal-policy.mjs';
import {freshGoalMemory} from './briefing.ts';
import type {ActionDiagnostic} from './briefing.ts';
import {effects} from './development.ts';
import type {Agent,World} from './types.ts';

type Target={x:number;y:number;phase:number};
export type GoalDecision={state:string;target:Target;distance:number;energy:number;cargo:number;delivered:number;recoveries:number;action:number;practice?:boolean};
export const STALL_LIMIT=48;
export const RECOVERY_AFTER=6;
const position=(a:{x:number;y:number})=>`${a.x},${a.y}`;
const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
const neighbors=(a:Agent)=>[[a.x,a.y-1],[a.x+1,a.y],[a.x,a.y+1],[a.x-1,a.y]];
const phases=['Gather resources','Return to depot','Explore','Recover energy'];
export function activateBriefing(w:World,a:Agent){const i=a.instructions;if(i?.pending&&i.pending.effectiveTurn<=w.turn){i.active=i.pending;i.pending=null;i.memory=freshGoalMemory(a.delivered);}}
function markLocation(a:Agent){const m=a.instructions!.memory,p=position(a);if(!m.locations.includes(p))m.locations.push(p);}
function objectiveTarget(w:World,a:Agent):Target|null {
  const i=a.instructions!,m=i.memory,plan=i.active?.plan;if(!plan||m.status==='stuck'||m.status==='complete')return null;
  markLocation(a);
  const goal=plan.objectives[m.objective];
  const complete=goal.kind==='collect'?a.delivered-m.startDelivered>=goal.amount:goal.kind==='explore'?m.locations.length>=goal.amount:distance(a,w.depot)===0&&a.cargo===0;
  if(complete){m.completed++;m.objective++;m.startDelivered=a.delivered;m.locations=[position(a)];m.stalled=0;m.bestDistance=1e9;m.target='';m.fallback=false;m.fallbackUsed=false;m.resourceId=undefined;m.returnPartial=false;m.retryCount=0;
    if(m.objective===plan.objectives.length){if(plan.repeat){m.objective=0;m.cycle++;}else{m.status='complete';m.message='Briefing complete. Review the results or give a new briefing.';return null;}}
  }
  const current=plan.objectives[m.objective],maxEnergy=effects(a.development!.allocation).maxEnergy;
  if(plan.restBelow!==null&&(a.energy<maxEnergy*plan.restBelow/100||(m.target==='rest'&&a.energy<maxEnergy*.9)))return {x:a.x,y:a.y,phase:3};
  if(m.fallback&&plan.whenBlocked==='return'){if(distance(a,w.depot)===0&&a.cargo===0){m.status='stuck';m.message='Returned to the depot after a stall. Review the briefing.';return null;}return {...w.depot,phase:1};}
  if(m.fallback&&plan.whenBlocked==='explore'&&m.locations.length>=8){m.fallback=false;m.stalled=0;m.target='';m.bestDistance=1e9;}
  if(m.returnPartial&&a.cargo===0&&distance(a,w.depot)===0){m.returnPartial=false;m.stalled=0;m.fallbackUsed=false;}
  if(m.returnPartial&&a.cargo>0)return {...w.depot,phase:1};
  if(current.kind==='return'||current.kind==='collect'&&(a.cargo>=a.capacity||a.delivered-m.startDelivered+a.cargo>=current.amount))return {...w.depot,phase:1};
  if(current.kind==='collect'&&!m.fallback){
    m.blockedResources=(m.blockedResources||[]).filter(r=>r.until>w.turn);
    let resource=w.resources.find(r=>r.id===m.resourceId&&r.stock>0);
    if(!resource&&m.resourceId&&a.cargo>0){m.resourceId=undefined;m.returnPartial=true;return {...w.depot,phase:1};}
    if(!resource)resource=w.resources.filter(r=>r.stock>0&&!m.blockedResources!.some(b=>b.id===r.id)).sort((r,s)=>distance(a,r)-distance(a,s)||r.id.localeCompare(s.id))[0];
    if(resource){m.resourceId=resource.id;return {...resource,phase:0};}
    if(a.cargo>0){m.returnPartial=true;return {...w.depot,phase:1};}
    return null;
  }
  const locations=new Set(m.locations);let target:Target|null=null;
  for(let y=0;y<w.size;y++)for(let x=0;x<w.size;x++)if(!locations.has(`${x},${y}`)&&(!plan.avoidHazards||!w.hazards.some(h=>h.x===x&&h.y===y))){const t={x,y,phase:2};if(!target||distance(a,t)<distance(a,target))target=t;}
  return target;
}
function allowed(w:World,a:Agent,legal:boolean[]){const result=[...legal];if(a.instructions?.active?.plan.avoidHazards)neighbors(a).forEach(([x,y],n)=>{if(w.hazards.some(h=>h.x===x&&h.y===y))result[n]=false;});return result;}
/** Bounded observations: phase, direction, distance, hazards, boundaries, energy and cargo. */
export function goalState(w:World,a:Agent,t:Target){
  const around=neighbors(a),hazards=around.reduce((n,[x,y],k)=>n+(w.hazards.some(h=>h.x===x&&h.y===y)?1<<k:0),0);
  const walls=around.reduce((n,[x,y],k)=>n+(x<0||y<0||x>=w.size||y>=w.size?1<<k:0),0),ratio=a.energy/effects(a.development!.allocation).maxEnergy;
  return `${t.phase}:${Math.sign(t.x-a.x)+1}:${Math.sign(t.y-a.y)+1}:${Math.min(4,distance(a,t))}:${hazards}:${walls}:${ratio<.3?0:ratio<.9?1:2}:${a.cargo===0?0:a.cargo>=a.capacity?2:1}`;
}
function recoveringLoop(a:Agent){const m=a.instructions!.memory;return m.stalled>=RECOVERY_AFTER&&m.recent.length>=RECOVERY_AFTER&&new Set(m.recent.slice(-RECOVERY_AFTER)).size<=2;}
function decisionChoices(w:World,a:Agent,t:Target,legal:boolean[]){
  let choices=allowed(w,a,legal);
  if(recoveringLoop(a)){
    // Recovery explores legal alternatives; it never supplies a route or a correct action.
    const safe=choices.map((ok,n)=>ok&&(n<6||n===6&&t.phase===3&&a.energy<effects(a.development!.allocation).maxEnergy*.9)&&(n>=4||!w.hazards.some(h=>h.x===neighbors(a)[n][0]&&h.y===neighbors(a)[n][1])));
    choices=safe.some(Boolean)?safe:[false,false,false,false,false,false,false,true];
    if(choices.slice(0,4).filter(Boolean).length>1){const previous=a.instructions!.memory.recent.at(-2);neighbors(a).forEach(([x,y],n)=>{if(`${x},${y}`===previous)choices[n]=false;});}
  }
  return choices;
}
function fallback(a:Agent){const i=a.instructions!,m=i.memory;if(!m.fallbackUsed&&i.active!.plan.whenBlocked!=='pause'){m.fallback=true;m.fallbackUsed=true;m.stalled=0;m.locations=[position(a)];m.bestDistance=1e9;m.target='';m.status='exploring';m.message='Trying the fallback in your briefing.';return true;}return false;}
function stuck(a:Agent,message:string){a.instructions!.memory.status='stuck';a.instructions!.memory.message=message;}
function diagnostic(w:World,a:Agent,t:Target|null,action:number|null,selection:ActionDiagnostic['selection'],reason:string){
  const m=a.instructions!.memory,goal=a.instructions!.active?.plan.objectives[m.objective];
  m.lastDecision={turn:w.turn,objective:goal?`${goal.kind} ${goal.amount}`:a.instructions!.active?'Briefing complete':'No briefing',target:t?{x:t.x,y:t.y}:null,phase:t?phases[t.phase]:null,state:t?goalState(w,a,t):null,action,selection,reason,distanceBefore:t?distance(a,t):null,distanceAfter:t?distance(a,t):null,progress:false,stalled:m.stalled,status:m.status};
}
export function decideGoal(w:World,a:Agent,legal:boolean[],practice=false):GoalDecision|null{
  if(w.lab?.version==='spark-lab-v1')return legacy.decideGoal(w,a,legal,practice);
  const i=a.instructions!,m=i.memory;
  if(!i.active){m.status='waiting';m.message='Add a briefing before deployment.';diagnostic(w,a,null,null,'idle',m.message);return null;}
  if(m.retryAt!==undefined){
    const opportunity=m.waitingForResources&&w.resources.some(r=>r.stock>0&&!m.blockedResources?.some(b=>b.id===r.id&&b.until>w.turn));
    if(w.turn<m.retryAt&&!opportunity){diagnostic(w,a,null,null,'idle',m.message);return null;}
    m.retryAt=undefined;m.waitingForResources=false;m.stalled=0;m.bestDistance=1e9;m.target='';m.fallback=false;m.fallbackUsed=false;m.recent=[];m.status='ready';
  }
  const t=objectiveTarget(w,a);
  if(!t){if(m.status!=='complete'&&m.status!=='stuck'){
    if(!practice&&i.active.plan.whenBlocked==='explore'){scheduleRetry(w,a,'No usable resource target is available.',true);}
    else {if(fallback(a))return decideGoal(w,a,legal,practice);stuck(a,'No supported target is available. Review the briefing.');}
  }diagnostic(w,a,null,null,'idle',m.message);return null;}
  if(m.stalled>=STALL_LIMIT){if(fallback(a))return decideGoal(w,a,legal,practice);if(!practice&&i.active.plan.whenBlocked==='explore')scheduleRetry(w,a,`No progress after ${STALL_LIMIT} decisions.`);else stuck(a,`No progress after ${STALL_LIMIT} decisions. Practice or revise the briefing.`);diagnostic(w,a,t,null,'idle',m.message);return null;}
  const key=t.phase===3?'rest':`${t.phase}:${position(t)}`;if(m.target!==key){m.target=key;m.bestDistance=distance(a,t);}
  const loop=recoveringLoop(a),choices=decisionChoices(w,a,t,legal),s=goalState(w,a,t);
  const chosen=selectGoalAction(i.policy,s,choices,w.seed+w.turn*65537+Number(a.id.split('-')[1])*7919,practice,loop);
  m.status=loop?'exploring':'working';m.message=loop?(chosen.action===7?'No safe alternative is available.':'No recent progress. Trying a safe alternative.'):phases[t.phase]+'.';
  const reason=(m.fallback?'Using the fallback in your briefing. ':'')+(loop?(chosen.action===7?'Stall recovery found no safe alternative.':'Stall recovery: trying an available alternative.'):chosen.exploring?'Exploring an available action.':chosen.action===7?'The learned policy selected Wait.':'The learned policy selected this action.');
  diagnostic(w,a,t,chosen.action,loop?'recovery':chosen.exploring?'exploration':'policy',reason);
  return {state:s,target:t,distance:distance(a,t),energy:a.energy,cargo:a.cargo,delivered:a.delivered,recoveries:a.recoveries,action:chosen.action,practice};
}
export function finishGoal(w:World,a:Agent,before:GoalDecision,legal:boolean[]):Transition{
  if(w.lab?.version==='spark-lab-v1')return legacy.finishGoal(w,a,before,legal);
  const m=a.instructions!.memory,t=before.target,nextDistance=distance(a,t),gathered=Math.max(0,a.cargo-before.cargo),delivered=a.delivered-before.delivered;
  const improved=nextDistance<m.bestDistance||gathered>0||delivered>0||(t.phase===3&&a.energy>before.energy);
  if(improved){m.stalled=0;m.bestDistance=nextDistance;if(gathered>0||delivered>0)m.retryCount=0;}else m.stalled++;
  m.recent.push(position(a));if(m.recent.length>8)m.recent.shift();
  let reward=-.15+(before.distance-nextDistance)*.8+gathered*4+delivered*8;
  if(before.action===6)reward+=t.phase===3&&a.energy>before.energy?1:-.4;
  if(before.action===7)reward-=.5;
  if(a.recoveries>before.recoveries)reward-=8;
  if(w.hazards.some(h=>h.x===a.x&&h.y===a.y)&&before.action<4)reward-=1;
  if(t.phase===2&&nextDistance===0)reward+=3;
  let next=objectiveTarget(w,a);
  if(next&&m.stalled>=STALL_LIMIT){if(fallback(a))next=objectiveTarget(w,a);else{if(!before.practice&&a.instructions!.active?.plan.whenBlocked==='explore')scheduleRetry(w,a,`No progress after ${STALL_LIMIT} decisions.`);else stuck(a,`No progress after ${STALL_LIMIT} decisions. Practice or revise the briefing.`);next=null;reward-=4;}}
  const terminal=!next||a.recovery>0;
  if(m.lastDecision){Object.assign(m.lastDecision,{distanceAfter:nextDistance,progress:improved,stalled:m.stalled,status:a.recovery>0?'recovering':m.status});if(m.status==='stuck'||m.status==='complete')m.lastDecision.reason+=' '+m.message;if(a.recovery>0)m.lastDecision.reason+=' Energy depleted; recovering at the depot.';}
  return {state:before.state,action:before.action,reward:Math.round(reward*100)/100,nextState:next?goalState(w,a,next):before.state,legal:next?decisionChoices(w,a,next,legal):Array(8).fill(false),terminal};
}
export function briefingStop(w:World):string|null{const m=w.agents[0].instructions?.memory;return m&&(m.status==='complete'||m.status==='stuck')?m.message:null;}

/** Bounded cooldown preserves learned actions; only the goal/target scaffold is reset. */
function scheduleRetry(w:World,a:Agent,reason:string,resources=false){
  const m=a.instructions!.memory;m.retryCount=(m.retryCount||0)+1;
  const delay=Math.min(300,30*2**Math.min(4,m.retryCount-1));
  if(m.resourceId&&!resources)m.blockedResources=[...(m.blockedResources||[]).filter(b=>b.id!==m.resourceId&&b.until>w.turn),{id:m.resourceId,until:w.turn+delay}].slice(-24);
  m.resourceId=undefined;m.returnPartial=a.cargo>0;m.retryAt=w.turn+delay;m.waitingForResources=resources;m.status='waiting';
  m.message=`${reason} Reassessing at turn ${m.retryAt}${a.cargo>0?' and returning the partial load':''}.`;
}
export function resumeRecoverableStall(w:World){
  if(w.lab?.version==='spark-lab-v1')return;
  for(const a of w.agents){const i=a.instructions;if(i?.active?.plan.whenBlocked==='explore'&&i.memory.status==='stuck'&&/^(No progress|No supported target)/.test(i.memory.message)){scheduleRetry(w,a,'Resuming the saved briefing.');i.memory.retryAt=w.turn;}}
}
