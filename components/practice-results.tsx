'use client';
import type {PracticeAssessment,PracticeMetrics} from '../game/briefing';
import {recommendedPractice} from '../game/practice-metrics';

export function PracticeResults({assessment}:{assessment:PracticeAssessment}){
  const rows:{label:string;value:(m:PracticeMetrics)=>string|number}[]=[
    {label:'Successful trials',value:m=>`${m.successes} / ${m.trials}`},
    {label:'Objectives completed',value:m=>m.objectives},{label:'Resources delivered',value:m=>m.delivered},
    {label:'Turns used',value:m=>m.turns},{label:'Idle turns',value:m=>m.idleTurns},
    {label:'Stalls / timeouts',value:m=>m.stalls},{label:'Energy recoveries',value:m=>m.recoveries},
  ];
  return <div className="practice-assessment"><h4>Measured performance</h4><p className="small-muted">{assessment.baseline.trials} separate server trials, up to {assessment.maxTurns} turns each, with matching properties and briefing. Repeating briefings are tested through one full cycle. These tests are a comparison, not a guarantee.</p>
    <div className="results-scroll" role="region" aria-label="Practice performance comparison" tabIndex={0}><table><thead><tr><th scope="col">Outcome</th><th scope="col">Starting policy</th><th scope="col">Best tested</th><th scope="col">Latest tested</th><th scope="col">Untrained</th></tr></thead><tbody>{rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th>{[assessment.baseline,assessment.best.metrics,assessment.latest.metrics,assessment.untrained].map((m,n)=><td key={n}>{row.value(m)}</td>)}</tr>)}</tbody></table></div>
    <p className="small-muted">Best checkpoint: batch {assessment.best.round}, {assessment.best.policy.updates.toLocaleString()} updates. Latest tested: {assessment.latest.updates.toLocaleString()} updates.</p>
    <p className={recommendedPractice(assessment)?'assessment-recommended':'soft-note'}>{recommendedPractice(assessment)?'The best checkpoint improved measured outcomes and is recommended for adoption.':'No useful improvement over the starting policy has been demonstrated yet. Continue practicing, or try the latest policy as an experiment.'}</p>
  </div>;
}
