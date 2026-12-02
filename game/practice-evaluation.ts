import {comparePractice} from './practice-metrics.ts';
export {recommendedPractice} from './practice-metrics.ts';
import {createWorld,enableDevelopment,stepWorld,agentEffects} from './engine.ts';
import {briefingStop} from './instruction-controller.ts';
import {freshGoalMemory} from './briefing.ts';
import type {PracticeAssessment,PracticeMetrics} from './briefing.ts';
import {createGoalPolicy} from '../public/goal-policy.mjs';
import type {GoalPolicy} from '../public/goal-policy.mjs';
import type {World,Model} from './types.ts';

export const PRACTICE_ASSESSMENT_VERSION='spark-practice-eval-v1';
export const ASSESSMENT_TRIALS=12;
export const PRACTICE_TURN_LIMIT=256;
export function practiceWorld(seed:number,source:World,scenario=seed%12):World{
  const w=enableDevelopment(createWorld(seed,1,12,source.config),'sandbox',source.agents[0].development),a=w.agents[0];
  a.instructions=structuredClone(source.agents[0].instructions!);a.instructions.pending=null;a.instructions.memory=freshGoalMemory();delete a.instructions.archivedPolicy;
  a.energy=agentEffects(a).maxEnergy;
  // Vary geometry and starting conditions, never supply actions or demonstrations.
  if(scenario===4)a.cargo=Math.min(2,a.capacity);
  if(scenario===5){a.energy=Math.max(1,Math.floor(a.energy*.25));a.x=w.resources[0].x;a.y=w.resources[0].y;}
  if(scenario>=6){a.x=scenario%2?w.size-1:0;a.y=scenario%3?w.depot.y:w.size-1;}
  for(let turn=0;turn<scenario%4;turn++)for(const p of [w.depot,...w.resources,...w.hazards,a]){const x=p.x;p.x=w.size-1-p.y;p.y=x;}
  return w;
}
export function evaluationSeeds(seed:number){return Array.from({length:ASSESSMENT_TRIALS},(_,n)=>1_000_000_000+seed%500_000_000+n*65537);}
export function evaluatePractice(source:World,policy:GoalPolicy,seed:number,model:Model):PracticeMetrics{
  const result:PracticeMetrics={trials:ASSESSMENT_TRIALS,successes:0,objectives:0,progress:0,delivered:0,turns:0,idleTurns:0,stalls:0,recoveries:0};
  for(const [scenario,trialSeed] of evaluationSeeds(seed).entries()){
    const w=practiceWorld(trialSeed,source,scenario),a=w.agents[0],i=a.instructions!;i.policy=policy;
    for(let turn=0;turn<PRACTICE_TURN_LIMIT;turn++){
      stepWorld(w,model);result.turns++;
      const decision=i.memory.lastDecision;if(decision?.turn===w.turn&&(decision.action===7||decision.action===6&&!decision.progress))result.idleTurns++;
      if(briefingStop(w)||i.memory.cycle>0)break;
    }
    result.successes+=Number(i.memory.status==='complete'||i.memory.cycle>0);result.objectives+=i.memory.completed;result.delivered+=a.delivered;
    const remaining=i.active!.plan.objectives[i.memory.objective];
    if(remaining&&i.memory.cycle===0)result.progress+=remaining.kind==='collect'?Math.min(remaining.amount,a.delivered-i.memory.startDelivered):remaining.kind==='explore'?Math.min(remaining.amount,i.memory.locations.length):0;
    result.stalls+=Number(i.memory.status==='stuck'||i.memory.status!=='complete'&&i.memory.cycle===0);result.recoveries+=a.recoveries;
  }
  return result;
}
export function createAssessment(source:World,seed:number,model:Model):PracticeAssessment{
  const policy=source.agents[0].instructions!.policy,baseline=evaluatePractice(source,policy,seed,model),untrained=policy.updates?evaluatePractice(source,createGoalPolicy(),seed,model):structuredClone(baseline);
  return {version:PRACTICE_ASSESSMENT_VERSION,seed,maxTurns:PRACTICE_TURN_LIMIT,baseline,untrained,latest:{updates:policy.updates,metrics:structuredClone(baseline)},best:{policy:structuredClone(policy),metrics:structuredClone(baseline),round:0}};
}
export function assessPractice(source:World,model:Model){
  const p=source.practice!,assessment=p.assessment!,policy=source.agents[0].instructions!.policy;
  if(assessment.latest.updates===policy.updates)return;
  const metrics=evaluatePractice(source,policy,assessment.seed,model);assessment.latest={updates:policy.updates,metrics};
  if(comparePractice(metrics,assessment.best.metrics)>0)assessment.best={policy:structuredClone(policy),metrics:structuredClone(metrics),round:p.rounds};
}
