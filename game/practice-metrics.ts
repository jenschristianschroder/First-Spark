import type {PracticeMetrics,PracticeAssessment} from './briefing.ts';

// Stable lexicographic ordering; more updates never count as an improvement.
export function comparePractice(a:PracticeMetrics,b:PracticeMetrics):number{
  const first=[a.successes,a.objectives,a.progress,-a.recoveries,-a.stalls,-a.turns,-a.idleTurns],second=[b.successes,b.objectives,b.progress,-b.recoveries,-b.stalls,-b.turns,-b.idleTurns];
  for(let n=0;n<first.length;n++)if(first[n]!==second[n])return Math.sign(first[n]-second[n]);return 0;
}
export function recommendedPractice(assessment:PracticeAssessment){const m=assessment.best.metrics;return (m.successes>0||m.objectives>0||m.delivered>0)&&comparePractice(m,assessment.baseline)>0;}
