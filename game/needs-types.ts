import type {Stock} from './lab-types.ts';

export type NeedGoal='survival'|'security'|'prosperity';
export type NeedPlan='recover'|'maintain'|'fiber'|'ore'|'process'|'frame'|'station'|'experiment'|'settle';
export type Technique='insulation'|'transport';
export type PlanMemory={attempts:number;successes:number;value:number;cooldownUntil:number};
export type NeedSnapshot={condition:number;energy:number;delivered:number;processed:number;frames:number;contributions:number;repairs:number;improvements:number;recoveries:number;fiberDeficit:number;oreDeficit:number};
export type NeedChoice={plan:NeedPlan;goal:NeedGoal;score:number;reason:string};
export type NeedEpisode={choice:NeedChoice;alternatives:NeedChoice[];started:number;before:NeedSnapshot;technique?:Technique};
export type NeedTrace={turn:number;started:number;plan:NeedPlan;goal:NeedGoal;reason:string;outcome:string;benefit:number;success:boolean;alternatives:NeedChoice[]};
export type NeedsAgent={
  version:'spark-needs-v1';condition:number;techniques:Record<Technique,number>;
  memory:Record<NeedPlan,PlanMemory>;episode:NeedEpisode|null;history:NeedTrace[];
  stats:{turns:number;conditionTotal:number;minimumCondition:number;secureTurns:number;vulnerableTurns:number;deliberateIdle:number;shortageWait:number;repairs:number;experiments:number;researchSpent:number;decisions:number;successfulPlans:number;goals:Record<NeedGoal,number>;maintenance:Stock;experimentation:Stock};
};
export type NeedsReport={
  detail?:'summary'|'full';
  version:'spark-needs-v1';meanCondition:number;minimumCondition:number;secureFraction:number;vulnerableFraction:number;deliberateIdleFraction:number;shortageWaitFraction:number;
  repairs:number;experiments:number;researchSpent:number;decisions:number;successfulPlans:number;maintenance:Stock;experimentation:Stock;goals:Record<NeedGoal,number>;
  agents:{id:string;condition:number;techniques:Record<Technique,number>;decisions:number;secureFraction:number;goal:NeedGoal|null;memory:Record<NeedPlan,PlanMemory>;history:NeedTrace[]}[];
};
