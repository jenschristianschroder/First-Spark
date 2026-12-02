import {chooseGoalAction} from '../public/goal-policy.mjs';
import type {Transition} from '../public/goal-policy.mjs';
import {freshGoalMemory} from './briefing.ts';
import {effects} from './development.ts';
import type {Agent,World} from './types.ts';

type Target={x:number;y:number;phase:number};
export type GoalDecision={state:string;target:Target;distance:number;energy:number;cargo:number;delivered:number;recoveries:number;action:number};
const position=(a:{x:number;y:number})=>`${a.x},${a.y}`;
const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function activateBriefing(w:World,a:Agent){const i=a.instructions;if(i?.pending&&i.pending.effectiveTurn<=w.turn){i.active=i.pending;i.pending=null;i.memory=freshGoalMemory(a.delivered);}}
function markLocation(a:Agent){const m=a.instructions!.memory,p=position(a);if(!m.locations.includes(p))m.locations.push(p);}
function objectiveTarget(w:World,a:Agent):Target|null {
  const i=a.instructions!,m=i.memory,plan=i.active?.plan;if(!plan||m.status==='stuck'||m.status==='complete')return null;
  markLocation(a);
  const goal=plan.objectives[m.objective];
  const complete=goal.kind==='collect'?a.delivered-m.startDelivered>=goal.amount:goal.kind==='explore'?m.locations.length>=goal.amount:distance(a,w.depot)===0&&a.cargo===0;
  if(complete){m.completed++;m.objective++;m.startDelivered=a.delivered;m.locations=[position(a)];m.stalled=0;m.bestDistance=1e9;m.target='';m.fallback=false;m.fallbackUsed=false;
    if(m.objective===plan.objectives.length){if(plan.repeat){m.objective=0;m.cycle++;}else{m.status='complete';m.message='Briefing complete. Review the results or give a new briefing.';return null;}}
    // A repeated return objective at the depot must consume a turn, not recurse.
  }
  const current=plan.objectives[m.objective],maxEnergy=effects(a.development!.allocation).maxEnergy;
  if(plan.restBelow!==null&&(a.energy<maxEnergy*plan.restBelow/100||(m.target==='rest'&&a.energy<maxEnergy*.9)))return {...a,phase:3};
  if(m.fallback&&plan.whenBlocked==='return'){if(distance(a,w.depot)===0&&a.cargo===0){m.status='stuck';m.message='Returned to the depot after a stall. Review the briefing.';return null;}return {...w.depot,phase:1};}
  if(m.fallback&&plan.whenBlocked==='explore'&&m.locations.length>=8){m.fallback=false;m.stalled=0;m.target='';m.bestDistance=1e9;}
  if(current.kind==='return'||current.kind==='collect'&&(a.cargo>=a.capacity||a.delivered-m.startDelivered+a.cargo>=current.amount))return {...w.depot,phase:1};
  if(current.kind==='collect'&&!m.fallback){const resource=w.resources.filter(r=>r.stock>0).sort((r,s)=>distance(a,r)-distance(a,s)||r.id.localeCompare(s.id))[0];return resource?{...resource,phase:0}:null;}
  // A target is a goal observation, not a route or action demonstration.
  const locations=new Set(m.locations);let target:Target|null=null;
  for(let y=0;y<w.size;y++)for(let x=0;x<w.size;x++)if(!locations.has(`${x},${y}`)&&(!plan.avoidHazards||!w.hazards.some(h=>h.x===x&&h.y===y))){const t={x,y,phase:2};if(!target||distance(a,t)<distance(a,target))target=t;}
  return target;
}
function allowed(w:World,a:Agent,legal:boolean[]){const result=[...legal];if(a.instructions?.active?.plan.avoidHazards){const neighbors=[[a.x,a.y-1],[a.x+1,a.y],[a.x,a.y+1],[a.x-1,a.y]];neighbors.forEach(([x,y],n)=>{if(w.hazards.some(h=>h.x===x&&h.y===y))result[n]=false;});}return result;}
function state(w:World,a:Agent,t:Target){const around=[[a.x,a.y-1],[a.x+1,a.y],[a.x,a.y+1],[a.x-1,a.y]],hazards=around.reduce((n,[x,y],k)=>n+(w.hazards.some(h=>h.x===x&&h.y===y)?1<<k:0),0);return `${t.phase}:${Math.sign(t.x-a.x)+1}:${Math.sign(t.y-a.y)+1}:${hazards}`;}
export function decideGoal(w:World,a:Agent,legal:boolean[],practice=false):GoalDecision|null{
  const i=a.instructions!;if(!i.active){i.memory.status='waiting';i.memory.message='Add a briefing before deployment.';return null;}
  const t=objectiveTarget(w,a),m=i.memory;
  if(!t){if(m.status!=='complete'&&m.status!=='stuck'){if(!m.fallbackUsed&&i.active.plan.whenBlocked!=='pause'){m.fallback=true;m.fallbackUsed=true;m.stalled=0;m.locations=[position(a)];return decideGoal(w,a,legal,practice);}m.status='stuck';m.message='No supported target is available. Review the briefing.';}return null;}
  if(m.stalled>=48){if(!m.fallbackUsed&&i.active.plan.whenBlocked!=='pause'){m.fallback=true;m.fallbackUsed=true;m.stalled=0;m.locations=[position(a)];m.bestDistance=1e9;m.target='';m.status='exploring';m.message='Trying the fallback in your briefing.';return decideGoal(w,a,legal,practice);}m.status='stuck';m.message='No progress after 48 decisions. Practice or revise the briefing.';return null;}
  const key=t.phase===3?'rest':`${t.phase}:${position(t)}`;
  if(m.target!==key){m.target=key;m.bestDistance=distance(a,t);}
  const choices=allowed(w,a,legal),loop=m.recent.length>=6&&new Set(m.recent.slice(-6)).size<=2;
  if(loop&&choices.slice(0,4).filter(Boolean).length>1){const previous=m.recent.at(-2),neighbors=[[a.x,a.y-1],[a.x+1,a.y],[a.x,a.y+1],[a.x-1,a.y]];neighbors.forEach(([x,y],n)=>{if(`${x},${y}`===previous)choices[n]=false;});}
  const s=state(w,a,t),action=chooseGoalAction(i.policy,s,choices,w.seed+w.turn*65537+Number(a.id.split('-')[1])*7919,practice||loop);
  m.status=loop?'exploring':'working';m.message=loop?'Repeated movement detected. Exploring an alternative.':t.phase===3?'Recovering energy.':t.phase===0?'Collecting resources.':t.phase===1?'Returning to the depot.':'Exploring new locations.';
  return {state:s,target:t,distance:distance(a,t),energy:a.energy,cargo:a.cargo,delivered:a.delivered,recoveries:a.recoveries,action};
}
export function finishGoal(w:World,a:Agent,before:GoalDecision,legal:boolean[]):Transition{
  const m=a.instructions!.memory,t=before.target,nextDistance=distance(a,t),gathered=Math.max(0,a.cargo-before.cargo),delivered=a.delivered-before.delivered;
  const improved=nextDistance<m.bestDistance||gathered>0||delivered>0||(t.phase===3&&a.energy>before.energy);
  if(improved){m.stalled=0;m.bestDistance=nextDistance;}else m.stalled++;
  m.recent.push(position(a));if(m.recent.length>8)m.recent.shift();
  let reward=-.15+(before.distance-nextDistance)*.8+gathered*4+delivered*8;
  if(before.action===6)reward+=t.phase===3?1:-.4;
  if(before.action===7)reward-=.5;
  if(a.recoveries>before.recoveries)reward-=8;
  if(w.hazards.some(h=>h.x===a.x&&h.y===a.y)&&before.action<4)reward-=1;
  if(t.phase===2&&nextDistance===0)reward+=3;
  const next=objectiveTarget(w,a),terminal=!next||a.recovery>0;
  return {state:before.state,action:before.action,reward:Math.round(reward*100)/100,nextState:next?state(w,a,next):before.state,legal:allowed(w,a,legal),terminal};
}
export function briefingStop(w:World):string|null{const m=w.agents[0].instructions?.memory;return m&&(m.status==='complete'||m.status==='stuck')?m.message:null;}
