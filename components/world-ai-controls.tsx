'use client';
import {useState} from 'react';
import type {AiConfig,Run} from '../game/types';

type Availability={ready:boolean;transport:string;message:string};
type Audit={id:string;turn:number;model:string;status:string;explanation:string;metrics:string|null};
type Props={run:Run;canAct:boolean;apply:(config:AiConfig)=>Promise<void>;step:()=>Promise<void>};
export function WorldAiControls({run,canAct,apply,step}:Props){
  const [draft,setDraft]=useState(run.state.ai!.config),[availability,setAvailability]=useState<Availability|null>(null),[events,setEvents]=useState<Audit[]>([]),[checking,setChecking]=useState(false),[error,setError]=useState('');
  const ai=run.state.ai!,editable=canAct&&run.mode==='admin';
  async function check(){setChecking(true);setError('');try{const r=await fetch('/api/game/world-ai/status');const data=await r.json();if(!r.ok)throw new Error(data.error);setAvailability(data);}catch(e){setError((e as Error).message);}finally{setChecking(false);}}
  async function history(){setError('');try{const r=await fetch(`/api/game/runs/${encodeURIComponent(run.id)}/ai-events`);const data=await r.json();if(!r.ok)throw new Error(data.error);setEvents(data);}catch(e){setError((e as Error).message);}}
  function number(key:keyof AiConfig,label:string,min:number,max:number,unit?:string,step=1){return <label className="field">{label}<input type="number" min={min} max={max} step={step} value={Number(draft[key])} disabled={!editable} onChange={e=>setDraft({...draft,[key]:Number(e.target.value)})}/>{unit&&<small>{unit}</small>}</label>;}
  return <section className="panel-section world-ai-controls" aria-labelledby="world-ai-title">
    <div className="row between"><h3 id="world-ai-title">OpenAI world manager</h3><span className={`tag ${ai.config.enabled?'blue':'neutral'}`}>{ai.pending?'Thinking':ai.config.enabled?'Enabled':'Off'}</span></div>
    <p className="small-muted">OpenAI adjusts resources and temporary hazards. The server checks every proposal before applying it.</p>
    {run.mode!=='admin'&&<p className="soft-note">Create an isolated admin test to use world AI.</p>}
    <button className="button full" disabled={checking} onClick={check}>{checking?'Checking access…':'Check OpenAI access'}</button>
    {availability&&<p className="soft-note" role="status">{availability.ready?'Access ready. ':''}{availability.message}</p>}
    {error&&<p role="alert" className="small-muted">{error}</p>}
    <label className="field">World AI<select value={draft.enabled?'on':'off'} disabled={!editable} onChange={e=>setDraft({...draft,enabled:e.target.value==='on'})}><option value="off">Off · fixed world rules</option><option value="on">On · fresh OpenAI proposals</option></select></label>
    <label className="field">OpenAI model<select value={draft.model} disabled={!editable} onChange={e=>setDraft({...draft,model:e.target.value as AiConfig['model']})}><option value="gpt-6-luna">GPT-6 Luna</option><option value="gpt-5.4-mini">GPT-5.4 mini</option></select></label>
    <label className="field">World direction<select value={draft.direction} disabled={!editable} onChange={e=>setDraft({...draft,direction:e.target.value as AiConfig['direction']})}>{['balanced','exploration','cooperation'].map(x=><option key={x} value={x}>{x[0].toUpperCase()+x.slice(1)}</option>)}</select></label>
    {number('interval','Evaluate every',60,3600,'Simulated turns; logical time waits for the response')}
    <details><summary>Change limits and spending</summary>
      <div className="field-pair">{number('allowance','Changes per request',0,3)}{number('resourceDelta','Maximum stock change',1,20)}</div>
      <div className="field-pair">{number('patchSize','Cells per hazard patch',1,8)}{number('coverage','Hazard coverage %',0,20)}</div>
      {number('duration','Hazard lifetime',60,3600,'Simulated turns')}
      {number('timeoutSeconds','Response timeout',5,60,'Seconds; failures pause the run')}
      <div className="field-pair">{number('maxRequests','Request limit',1,20)}{number('budgetUsd','AI allowance, USD',0.03,1,undefined,0.01)}</div>
      <p className="small-muted">Each request reserves $0.03. Reported cost replaces the reservation when available; unknown costs keep it. This is an app allowance, not a provider billing cap.</p>
    </details>
    <button className="button full" disabled={!editable} onClick={()=>apply(draft)}>Apply world AI settings</button>
    <button className="button full" disabled={!editable||!ai.config.enabled} onClick={step}>Run one AI turn</button>
    <div className="fact-row"><span>Requests</span><strong>{ai.requests} / {ai.config.maxRequests}</strong></div>
    <div className="fact-row"><span>Cost + reservations</span><strong>${ai.chargedUsd.toFixed(4)}</strong></div>
    {ai.config.enabled&&<div className="fact-row"><span>Next evaluation</span><strong>Turn {ai.nextTurn}</strong></div>}
    {ai.last&&<div className="soft-note"><strong>{ai.last.status.replaceAll('_',' ')} · turn {ai.last.turn}</strong><p>{ai.last.explanation}</p><small>{ai.last.model} · {(ai.last.elapsedMs/1000).toFixed(1)}s</small></div>}
    <details><summary onClick={history}>OpenAI audit history</summary><button className="text-button" onClick={history}>Refresh history</button>{events.map(e=><div className="soft-note" key={e.id}><strong>Turn {e.turn} · {e.status.replaceAll('_',' ')}</strong><p>{e.explanation||'Request in progress.'}</p><small>{e.model}</small></div>)}{events.length===0&&<p className="small-muted">No recorded OpenAI requests.</p>}</details>
  </section>;
}
