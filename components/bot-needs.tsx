import type {NeedsAgent,NeedsReport,NeedPlan} from '../game/needs-types';

const names:Record<NeedPlan,string>={recover:'Recover safely',maintain:'Maintain condition',fiber:'Replenish fiber',ore:'Gather needed ore',process:'Process useful alloy',frame:'Improve carrying capacity',station:'Support shared recovery',experiment:'Test an improvement',settle:'Conserve resources'};
const percent=(n:number)=>`${(n*100).toFixed(1)}%`;
const title=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
export function BotNeeds({needs:n}:{needs:NeedsAgent}){
  const episode=n.episode,last=n.history.at(-1);
  return <section className="bot-needs" aria-label="Needs and decisions">
    <h4>Survive and prosper</h4>
    <div className="need-condition"><label htmlFor="bot-condition">Condition <b>{n.condition.toFixed(0)}%</b></label><meter id="bot-condition" min={0} max={100} low={30} high={65} optimum={100} value={n.condition}/></div>
    <p><span className="tag blue">{title(episode?.choice.goal??last?.goal??'security')}</span></p>
    <h4>{episode?names[episode.choice.plan]:'Reassessing needs'}</h4>
    <p>{episode?.choice.reason??'The next server turn will compare available choices.'}</p>
    <dl><div><dt>Material improvements</dt><dd>{n.techniques.insulation*10}% less condition wear · {n.techniques.transport*3}% less action energy</dd></div><div><dt>Experience retained</dt><dd>{n.stats.decisions.toLocaleString()} evaluated plans · {n.stats.successfulPlans.toLocaleString()} completed</dd></div><div><dt>Materials put to use</dt><dd>{n.stats.repairs} repairs · {n.stats.experiments} improvements · {n.stats.researchSpent} research invested</dd></div></dl>
    {episode&&episode.alternatives.length>0&&<details><summary>Other choices considered</summary><ul>{episode.alternatives.map(c=><li key={c.plan}><b>{names[c.plan]}</b><p>{c.reason}</p></li>)}</ul></details>}
    <details><summary>Recent decisions and outcomes</summary>{n.history.length?<ol className="need-history">{[...n.history].reverse().slice(0,8).map((h,i)=><li key={`${h.turn}-${i}`}><small>Turns {h.started}–{h.turn} · {title(h.goal)}</small><b>{names[h.plan]}</b><p>{h.reason}</p><p className="need-outcome">{h.outcome}</p></li>)}</ol>:<p>No outcomes yet. Each bot starts with empty experience memory.</p>}</details>
    <p className="small-muted">Decisions use current needs, known world information and measured past outcomes. These are planner records, not generated thoughts.</p>
  </section>;
}
export function NeedsResults({report:r}:{report:NeedsReport}){
  return <section className="needs-results" aria-label="Survival and prosperity results"><h4>Wellbeing and purposeful activity</h4>
    <div className="lab-metrics"><div><small>Mean condition</small><strong>{r.meanCondition.toFixed(1)}%</strong></div><div><small>Secure time</small><strong>{percent(r.secureFraction)}</strong></div><div><small>Deliberate rest / wait</small><strong>{percent(r.deliberateIdleFraction)}</strong></div><div><small>Shortage waiting</small><strong>{percent(r.shortageWaitFraction)}</strong></div></div>
    <p>Lowest condition: {r.minimumCondition.toFixed(1)}%. Vulnerable time: {percent(r.vulnerableFraction)}. Secure means condition ≥65%, energy ≥25% and at least two shared fiber per participant.</p>
    <p>{r.repairs.toLocaleString()} repairs consumed {r.maintenance.fiber.toLocaleString()} fiber. {r.experiments} improvements consumed {r.experimentation.fiber} fiber, {r.experimentation.alloy} alloy and {r.researchSpent} research.</p>
    <p>{r.successfulPlans.toLocaleString()} of {r.decisions.toLocaleString()} evaluated plans completed. Goal time: {r.goals.survival.toLocaleString()} survival · {r.goals.security.toLocaleString()} security · {r.goals.prosperity.toLocaleString()} prosperity.</p>
    <p className="small-muted">Collection is a means to wellbeing. A secure bot can rest; a larger stockpile is not automatically better. This milestone has two material techniques, each with four improvements. It does not yet provide open-ended invention or validate years of engagement.</p>
  </section>;
}
