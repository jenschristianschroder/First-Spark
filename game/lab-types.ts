import type {Agent,Config} from './types.ts';
import type {NeedsAgent,NeedsReport} from './needs-types.ts';

export type Material='fiber'|'ore'|'alloy';
export type Stock=Record<Material,number>;
export type BotProfile='balanced'|'power'|'stamina'|'resilience'|'mixed';
export type BotRole='generalist'|'gatherer'|'processor'|'builder';
export type EconomyAgent={
  controller:'reference-bot'|'needs-bot'|'player-policy';role:BotRole;profile:string;inventory:Stock;
  deliveries:Stock;contributions:number;processed:number;toolLife:number;toolsMade:number;
  waitTurns:number;restTurns:number;firstDelivery:number|null;firstRespec:number|null;reason:string;
  startingResearch?:number;
  needs?:NeedsAgent;
  projectCargo?:boolean;
  returningCargo?:boolean;
  targetResource?:string;
  activity?:{moves:number;gathers:number;deliveredLoads:number;fullLoads:number;recentFullLoads:number[];frameUses:number;productive:number;scarcityWait:number;buildChanges:number;respecs:number;respecResearch:number;lastReview:number;reviewReason:string};
};
export type Economy={
  version:'spark-economy-v1'|'spark-economy-v2'|'spark-economy-v3';stock:Stock;
  project:{x:number;y:number;materials:Stock;work:number;completedAt:number|null;active:boolean;nextMaintenance:number;maintenancePaid:number;uptime:number;contributors:Record<string,number>};
  initial:Stock;regenerated:Stock;produced:Stock;consumed:Stock;lost:Stock;
  toolsEnabled:boolean;projectEnabled:boolean;maintenanceInterval:number;
  renewal?:{interval:number;nextTurn:number;discovered:Stock;deposits:number};
};
export type LabConfig={
  seeds:number[];population:1|10|100;profiles:BotProfile[];horizon:number;pace:0|1|10|100;
  scenario:'balanced'|'scarce'|'hazardous';world:Config;includeSpark:boolean;
  toolsEnabled:boolean;projectEnabled:boolean;budgetSeconds:number;
  mode?:'baseline'|'persistent'|'needs';development?:'fixed'|'invest'|'adaptive';oreRenewal?:number;
};
export type LabSample={turn:number;delivered:number;stock:Stock;remaining:Stock;active:boolean;waiting:number;needs?:{condition:number;secure:number;improvements:number;deliberateIdle:number}};
export type LabResult={
  index:number;seed:number;profile:BotProfile;turns:number;delivered:number;recoveries:number;waitFraction:number;
  stock:Stock;remaining:Stock;consumed:Stock;lost:Stock;tools:number;projectTurn:number|null;projectUptime:number;
  contributors:number;zeroContributors:number;minimumDelivered:number;maximumDelivered:number;
  pointsEarned:number;researchEarned:number;firstRespec:number|null;firstDelivery:number|null;
  spark:null|{delivered:number;recoveries:number;waiting:number;status:string};
  samples:LabSample[];digest:string;
  needs?:NeedsReport;
  lifetime?:{accounting:{initial:Stock;regenerated:Stock;produced:Stock;carried:Stock;project:Stock;residual:Stock};renewed:Stock;discoveries:number;frameUses:number;unusedFrames:number;productiveActions:number;scarcityWait:number;buildChanges:number;respecs:number;respecResearch:number;masteryStages:number;unspentPoints:number;workResearch:number;recoveryResearch:number;startingResearch:number;respecAlreadyAffordable:number;agents:{id:string;profile:string;delivered:number;productiveActions:number;waitTurns:number;frameUses:number;buildChanges:number;respecs:number;points:number;unspent:number;research:number;mastery:number}[]};
};
export type LabState={
  version:'spark-lab-v1'|'spark-lab-v2'|'spark-lab-v3';config:LabConfig;
  source:{runId:string;revision:number;agent:Agent};caseIndex:number;results:LabResult[];samples:LabSample[];
  sequence:number;execution:{startedAt:number;baseElapsed:number;baseTurns:number;workflowId:string|null}|null;
  budgetSeconds?:number;
};
