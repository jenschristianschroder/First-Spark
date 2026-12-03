'use client';
import {useEffect,useRef,useState} from 'react';
import {Plus,Minus,LocateFixed,Layers3,Eye,X} from 'lucide-react';
import type {GameView as View} from '../lib/game-client';
import {VisualGlyph} from './resource-display';
import {mapTap} from '../lib/map-interaction';
import type {MapPress} from '../lib/map-interaction';

export function WorldMap({run,selected,onSelect,fixture,onFixture,allowFixtures=true}:{run:View;selected:string;onSelect:(id:string)=>void;fixture:string;onFixture:(value:string)=>void;allowFixtures?:boolean}) {
  const [span,setSpan]=useState(run.state.size+2),[pan,setPan]=useState({x:-1,y:-1}),[layerOpen,setLayerOpen]=useState(false),[showList,setShowList]=useState(false),[filter,setFilter]=useState('');
  const [picker,setPicker]=useState<{x:number;y:number}|null>(null),[showTypes,setShowTypes]=useState(false);
  const drag=useRef<{x:number;y:number;px:number;py:number}|null>(null),pointers=useRef(new Map<number,{x:number;y:number}>()),pinch=useRef<number|null>(null),press=useRef<MapPress|null>(null),multiTouch=useRef(false);
  useEffect(()=>{setSpan(run.state.size+2);setPan({x:-1,y:-1});setPicker(null);},[run.id,run.state.size]);
  const zoom=(factor:number)=>{setSpan(s=>{const next=Math.min(run.state.size+8,Math.max(4,s*factor));setPan(p=>({x:p.x+(s-next)/2,y:p.y+(s-next)/2}));return next;});};
  const focus=()=>{const a=run.state.agents[0];setPan({x:a.x+.5-span/2,y:a.y+.5-span/2});onSelect(a.id);setPicker(null);};
  const visual=run.visuals.find(v=>v.id===selected),items=run.visuals.filter(v=>(v.label+' '+v.kind+' '+(v.resource?.typeName||'')+' '+(v.resource?.code||'')).toLowerCase().includes(filter.toLowerCase()));
  const coordinates=Array.from({length:run.state.size+1},(_,i)=>i);
  const resourceTypes=[...new Map(run.visuals.filter(v=>v.resource).map(v=>[v.resource!.typeId,v])).values()].sort((a,b)=>a.resource!.typeName.localeCompare(b.resource!.typeName));
  function inspect(id:string){const v=run.visuals.find(v=>v.id===id);if(!v)return;onSelect(id);setLayerOpen(false);setShowTypes(false);setShowList(false);setPicker(run.visuals.filter(o=>o.x===v.x&&o.y===v.y).length>1?{x:v.x,y:v.y}:null);}
  const maxLabel=Math.floor((span-.5)/.13),suffix=visual?.resource?` · ${visual.resource.stock}/${visual.resource.capacity}${visual.resource.depleted?' · Empty':''}`:'';
  const name=visual?.resource?.typeName||visual?.label||'',nameLimit=Math.max(3,maxLabel-suffix.length),shortName=Array.from(name).length>nameLimit?Array.from(name).slice(0,nameLimit-1).join('')+'…':name;
  const label=shortName+suffix,labelWidth=Math.max(1.2,label.length*.13+.2),labelX=visual?Math.max(pan.x+labelWidth/2+.1,Math.min(visual.x+.5,pan.x+span-labelWidth/2-.1)):0,labelY=visual?Math.max(pan.y+.6,visual.y-.12):0;
  const labelVisible=visual&&visual.x+.5>=pan.x&&visual.x+.5<=pan.x+span&&visual.y+.5>=pan.y&&visual.y+.5<=pan.y+span;
  return <div className="map-region" onKeyDown={e=>{if(e.key==='Escape'){setPicker(null);setShowTypes(false);setShowList(false);setLayerOpen(false);}}}>
    <div className="map-meta"><span><span className="tiny-cross">+</span>{run.state.size} × {run.state.size} region</span><span>{fixture?'Synthetic display test':'Select any object to inspect'}</span></div>
    <svg className="world-map" viewBox={`${pan.x} ${pan.y} ${span} ${span}`} role="group" aria-label={`World at turn ${run.state.turn}. Select an object or use the object list.`} tabIndex={0}
      onPointerDown={e=>{
        const id=(e.target as Element).closest('[data-entity]')?.getAttribute('data-entity')||null;
        if(!pointers.current.size){multiTouch.current=false;press.current={id:e.pointerId,x:e.clientX,y:e.clientY,entityId:id,moved:false};drag.current={x:e.clientX,y:e.clientY,px:pan.x,py:pan.y};}
        pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(pointers.current.size>=2){multiTouch.current=true;press.current=null;const p=[...pointers.current.values()];pinch.current=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);drag.current=null;}
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={e=>{
        if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        if(press.current&&Math.hypot(e.clientX-press.current.x,e.clientY-press.current.y)>6)press.current.moved=true;
        if(pointers.current.size===2&&pinch.current){const p=[...pointers.current.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(d>0)zoom(pinch.current/d);pinch.current=d;}
        else if(drag.current&&press.current?.moved){const scale=span/Math.min(e.currentTarget.clientWidth,e.currentTarget.clientHeight);setPan({x:drag.current.px-(e.clientX-drag.current.x)*scale,y:drag.current.py-(e.clientY-drag.current.y)*scale});}
      }}
      onPointerUp={e=>{
        const id=mapTap(press.current,{id:e.pointerId,x:e.clientX,y:e.clientY},multiTouch.current);if(id)inspect(id);
        pointers.current.delete(e.pointerId);drag.current=null;pinch.current=null;press.current=null;if(!pointers.current.size)multiTouch.current=false;
        if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
      }} onPointerCancel={()=>{pointers.current.clear();drag.current=null;pinch.current=null;press.current=null;multiTouch.current=false;}}
      onKeyDown={e=>{const moves:Record<string,number[]>={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(moves[e.key]){e.preventDefault();setPan(p=>({x:p.x+moves[e.key][0],y:p.y+moves[e.key][1]}));}}}>
      <defs><pattern id="hazard-pattern" width=".16" height=".16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" x2="0" y1="0" y2=".16" stroke="currentColor" strokeWidth=".035"/></pattern></defs>
      <rect className="region-ground" x="0" y="0" width={run.state.size} height={run.state.size} rx=".08"/>
      <g className="grid-lines">{coordinates.map(i=><g key={i}><line x1={i} y1={0} x2={i} y2={run.state.size}/><line x1={0} y1={i} x2={run.state.size} y2={i}/></g>)}</g>
      <g className="coordinates">{coordinates.slice(0,-1).filter(i=>i%2===0).map(i=><g key={i}><text x={i+.5} y="-.27" textAnchor="middle">{String(i).padStart(2,'0')}</text><text x="-.3" y={i+.55} textAnchor="end">{String(i).padStart(2,'0')}</text></g>)}</g>
      {[...run.visuals].sort((a,b)=>Number(a.id===selected)-Number(b.id===selected)).map(v=><g key={v.id} data-entity={v.id} className={`world-entity ${v.id===selected?'selected':''} ${v.synthetic?'synthetic':''}`} transform={`translate(${v.x+.5} ${v.y+.5})`} role="button" tabIndex={0} aria-pressed={v.id===selected} aria-label={v.resource?`${v.resource.typeName}, ${v.resource.stock} of ${v.resource.capacity} units, ${v.resource.depleted?'depleted':'available'}, position ${v.x}, ${v.y}`:`${v.label}, ${v.kind}, position ${v.x}, ${v.y}`} onClick={e=>{if(e.detail===0){e.stopPropagation();inspect(v.id);}}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();inspect(v.id);}}}>
        <title>{v.resource?`${v.resource.typeName} · ${v.resource.stock}/${v.resource.capacity}${v.resource.depleted?' · Depleted':''}`:`${v.label} · ${v.kind}`}</title><circle className="hit-area" r=".48"/>{v.id===selected&&<rect className="selection-box" x="-.44" y="-.44" width=".88" height=".88" rx=".12" vectorEffect="non-scaling-stroke"/>}<VisualGlyph visual={v}/>
      </g>)}
      {run.state.agents.length>1&&Object.entries(run.state.agents.reduce((m,a)=>{const k=`${a.x},${a.y}`;m[k]=(m[k]||0)+1;return m;},{} as Record<string,number>)).filter(([,n])=>n>1).map(([p,n])=>{const [x,y]=p.split(',').map(Number);return <text key={p} className="cluster-label" x={x+.92} y={y+.2}>{n}</text>;})}
      {labelVisible&&<g className="map-label" transform={`translate(${labelX} ${labelY})`}><rect x={-labelWidth/2} y="-.4" width={labelWidth} height=".48" rx=".1"/><text y="-.08" textAnchor="middle">{label}</text></g>}
    </svg>
    <div className="map-tools"><button className="icon-button" aria-label="Find focus agent" title="Find focus agent" onClick={focus}><LocateFixed size={18}/></button><div className="tool-group"><button className="icon-button" aria-label="Zoom in" onClick={()=>zoom(.8)}><Plus size={18}/></button><button className="icon-button" aria-label="Zoom out" onClick={()=>zoom(1.25)}><Minus size={18}/></button></div>{allowFixtures&&<button className={`icon-button ${layerOpen?'active':''}`} aria-label="Map layers" aria-expanded={layerOpen} onClick={()=>{setLayerOpen(!layerOpen);setShowTypes(false);setPicker(null);setShowList(false);}}><Layers3 size={18}/></button>}<button className="icon-button" aria-label="Open object list" aria-expanded={showList} onClick={()=>{setShowList(!showList);setLayerOpen(false);setShowTypes(false);setPicker(null);}}><Eye size={18}/></button></div>
    {layerOpen&&<div className="map-popover"><div className="row between"><strong>Display layers</strong><button className="small-icon" aria-label="Close layers" onClick={()=>setLayerOpen(false)}><X size={16}/></button></div><p>Explore how unfamiliar shapes are rendered.</p><label><input type="radio" checked={!fixture} onChange={()=>onFixture('')}/> World objects</label><label><input type="radio" checked={fixture==='assemblies'} onChange={()=>onFixture('assemblies')}/> Synthetic assemblies</label><label><input type="radio" checked={fixture==='dense'} onChange={()=>onFixture('dense')}/> Dense display fixture</label><small>Display tests have no simulated behavior.</small></div>}
    {showList&&<div className="object-list"><div className="row between"><strong>Objects</strong><button className="small-icon" aria-label="Close object list" onClick={()=>setShowList(false)}><X size={16}/></button></div><input aria-label="Filter objects" placeholder="Find an object or resource type…" value={filter} onChange={e=>setFilter(e.target.value)}/><div>{items.slice(0,180).map(v=><button key={v.id} className={v.id===selected?'selected':''} onClick={()=>{onSelect(v.id);setPicker(null);}}><span>{v.label}</span><small>{v.resource?`${v.resource.code} · ${v.resource.stock}/${v.resource.capacity} remaining${v.resource.depleted?' · Depleted':''}`:v.kind}</small></button>)}</div></div>}
    {picker&&<div className="map-picker"><div className="row between"><strong>Inspect at {picker.x}, {picker.y}</strong><button className="small-icon" aria-label="Close object chooser" onClick={()=>setPicker(null)}><X size={16}/></button></div><p className="small-muted">Objects share this location.</p><div>{run.visuals.filter(v=>v.x===picker.x&&v.y===picker.y).map(v=><button className="object-choice" key={v.id} onClick={()=>{onSelect(v.id);setPicker(null);}}><span>{v.resource?.typeName||v.label}</span><small>{v.resource?`${v.resource.stock}/${v.resource.capacity} units${v.resource.depleted?' · Depleted':''}`:v.kind}</small></button>)}</div></div>}
    {showTypes&&<div className="map-type-key"><div className="row between"><strong>Resource types</strong><button className="small-icon" aria-label="Close resource key" onClick={()=>setShowTypes(false)}><X size={16}/></button></div><p className="small-muted">Shape and symbol identify the type. The bar shows remaining stock; a dashed outline and 0 mean depleted.</p><div>{resourceTypes.map(v=><div className="resource-key-row" key={v.resource!.typeId}><svg viewBox="-.6 -.6 1.2 1.2" width="32" height="32" aria-hidden="true"><VisualGlyph visual={v} identityOnly/></svg><span><strong>{v.resource!.typeName}</strong><small>{v.resource!.code}</small></span></div>)}</div></div>}
    <div className="map-legend"><span><i className="legend-agent"/> Agent</span>{resourceTypes.slice(0,1).map(v=><span key={v.resource!.typeId}><svg viewBox="-.6 -.6 1.2 1.2" width="20" height="20" aria-hidden="true"><VisualGlyph visual={v} identityOnly/></svg><span className="resource-legend-name">{v.resource!.typeName}</span></span>)}<span><i className="legend-depleted"/> Empty</span><span><i className="legend-hazard"/> Hazard</span><span><i className="legend-depot"/> Depot</span>{resourceTypes.length>0&&<button className="resource-key-button" aria-expanded={showTypes} onClick={()=>{setShowTypes(!showTypes);setPicker(null);setLayerOpen(false);setShowList(false);}}>Types ({resourceTypes.length})</button>}</div>
  </div>;
}
