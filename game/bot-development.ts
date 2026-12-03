import {assignedPoints,investmentLimit,pointTotal,quoteBuild,queueBuild,researchBalance} from './development.ts';
import type {Agent,World} from './types.ts';

/** Simulates player build decisions only for isolated, explicitly opted-in reference bots. */
export function reviewBotBuild(w:World,a:Agent){
  const mode=w.lab?.config.development,d=a.development,b=a.economy,s=b?.activity;
  if((!w.lab||!['spark-lab-v2','spark-lab-v3'].includes(w.lab.version))||!mode||mode==='fixed'||(!b||b.controller==='player-policy')||!s||!d||d.pending||a.recovery||a.cargo||a.x!==w.depot.x||a.y!==w.depot.y||w.turn-s.lastReview<300)return;
  s.lastReview=w.turn;
  const proposed={...d.allocation},priority=b.profile==='power'?['efficiency','carrying','reserve','tolerance','recovery']:b.profile==='resilience'?['efficiency','tolerance','recovery','reserve','carrying']:['efficiency','reserve','carrying','tolerance','recovery'];
  const room=(id:string)=>d.unlocked.includes(id)&&proposed[id]<investmentLimit(id,d);
  let unspent=pointTotal(d)-assignedPoints(proposed);
  for(const id of priority)while(unspent>0&&room(id)){proposed[id]++;unspent--;}
  let reason='Invested earned points in the reference build.';
  if(mode==='adaptive'&&w.turn>=600&&researchBalance(d)>=3){
    const underfilled=s.deliveredLoads>=2&&s.fullLoads/s.deliveredLoads<.25;
    const from=(!w.hazards.length||w.config.hazardCost===0)&&proposed.tolerance>0?'tolerance':underfilled&&proposed.carrying>2?'carrying':null;
    const to=['efficiency','reserve','recovery'].find(id=>id!==from&&room(id));
    if(from&&to){proposed[from]--;proposed[to]++;reason=`Shifted one ${from} point to ${to}: ${from==='carrying'?'most deliveries are partial':'hazard protection has no current benefit'}.`;}
  }
  const quote=quoteBuild(d,proposed,a.cargo,w.turn,w.turn),receipt=queueBuild(d,quote,`bot-${a.id}-${w.turn}`);
  if(receipt){s.buildChanges++;if(receipt.cost){s.respecs++;s.respecResearch+=receipt.cost;}s.reviewReason=reason;}
}
