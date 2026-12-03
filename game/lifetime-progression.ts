import {MILESTONES,LEAVES,researchBalance} from './development.ts';
import type {Development,Grant,Growth} from './development.ts';

export const PROGRESSION_VERSION='spark-lifetime-v1';
export const RECOVERY_RESEARCH_INTERVAL=300;
export const REWARD_HISTORY_LIMIT=256;
export const masteryThreshold=(stage:number)=>Math.ceil(250*Math.pow(stage+1,1.5));
export function ensureGrowth(d:Development):Growth {
  return d.growth??=( {version:1,contribution:0,stages:0,productiveActions:0,researchCycles:0,recoveryTurns:0,recoveryGrants:0,archivedPoints:0,archivedResearch:0,archivedGrants:0,milestones:d.grants.filter(g=>MILESTONES.some(m=>m.id===g.id)).map(g=>g.id),workResearch:0,recoveryResearch:0} );
}
function record(d:Development,g:Grant){
  d.grants.push(g);
  if(d.grants.length>REWARD_HISTORY_LIMIT){
    const growth=ensureGrowth(d),removed=d.grants.splice(1,d.grants.length-128);
    growth.archivedPoints+=removed.reduce((n,g)=>n+g.points,0);growth.archivedResearch+=removed.reduce((n,g)=>n+g.research,0);growth.archivedGrants+=removed.length;
  }
}
export type WorkEvidence={action:number;gathered:number;work:number};
/** Only verified work and newly visited cells count. Wait/rest and repeated walking do not. */
export function awardLifetimeProgress(d:Development,turn:number,x:number,y:number,delivered:number,evidence:WorkEvidence):Grant[]{
  const growth=ensureGrowth(d),position=`${x},${y}`,newLocation=evidence.action<4&&!d.visited.includes(position);
  if(newLocation)d.visited.push(position);
  d.delivered+=delivered;
  const productive=newLocation||delivered>0||evidence.gathered>0||evidence.work>0,earned:Grant[]=[];
  const grant=(g:Grant)=>{record(d,g);earned.push(g);};
  if(productive){d.activeTurns++;growth.productiveActions++;}
  growth.contribution+=delivered+Number(newLocation)+evidence.work;
  for(const m of MILESTONES)if(!growth.milestones.includes(m.id)&&(m.metric==='visited'?d.visited.length:d[m.metric])>=m.target){growth.milestones.push(m.id);grant({id:m.id,turn,label:m.label,points:m.points,research:m.research});}
  const cycles=Math.floor(growth.productiveActions/100);
  while(growth.researchCycles<cycles){growth.researchCycles++;growth.workResearch+=5;grant({id:`useful-work-${growth.researchCycles}`,turn,label:'Research from 100 useful work actions',points:0,research:5});}
  while(growth.contribution>=masteryThreshold(growth.stages)){
    growth.stages++;grant({id:`mastery-${growth.stages}`,turn,label:`Field mastery ${growth.stages}`,points:1,research:2});
  }
  for(const p of LEAVES)if(d.activeTurns>=p.unlockAt&&!d.unlocked.includes(p.id))d.unlocked.push(p.id);
  return earned;
}
/** A bounded safety net, never an idle attribute-point or unlimited research faucet. */
export function recoveryResearch(d:Development,turn:number):Grant|null {
  const g=ensureGrowth(d);g.recoveryTurns++;
  if(g.recoveryTurns%RECOVERY_RESEARCH_INTERVAL!==0||researchBalance(d)>=3)return null;
  const research=3-researchBalance(d);g.recoveryGrants++;g.recoveryResearch+=research;
  const grant={id:`recovery-research-${g.recoveryGrants}`,turn,label:'Respec recovery allowance',points:0,research};record(d,grant);return grant;
}
