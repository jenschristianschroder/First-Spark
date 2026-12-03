import type {World} from './types.ts';

/** Viewer payloads are summaries; simulation checkpoints and report exports retain evidence. */
export function labViewState(w:World):World {
  if(w.lab?.version!=='spark-lab-v3')return w;
  return {...w,agents:w.agents.map(a=>{
    const b=a.economy,n=b?.needs;if(!b||!n)return a;
    return {...a,economy:{...b,needs:{...n,history:n.history.slice(-8).map(h=>({...h,alternatives:[]}))}}};
  }),lab:{...w.lab,results:w.lab.results.map(r=>r.needs?{...r,needs:{...r.needs,detail:'summary',agents:[]}}:r)}};
}
