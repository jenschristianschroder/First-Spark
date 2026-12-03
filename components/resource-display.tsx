import type {Primitive,Visual} from '../game/types';

function primitive(p:Primitive,i:number){
  const props={className:`geometry ${p.role}`,vectorEffect:'non-scaling-stroke' as const};
  if(p.kind==='circle')return <circle key={i} {...props} cx={p.x} cy={p.y} r={p.radius}/>;
  if(p.kind==='rect')return <rect key={i} {...props} x={p.x} y={p.y} width={p.width} height={p.height} rx=".035"/>;
  if(p.kind==='polygon')return <polygon key={i} {...props} points={p.points?.map(point=>point.join(',')).join(' ')}/>;
  if(p.kind==='line')return <polyline key={i} {...props} points={p.points?.map(point=>point.join(',')).join(' ')}/>;
  return <rect key={i} {...props} x="-.2" y="-.2" width=".4" height=".4"/>;
}
export function VisualGlyph({visual,identityOnly=false}:{visual:Visual;identityOnly?:boolean}){
  const r=visual.resource,depleted=!identityOnly&&r?.depleted;
  return <g className={r?`resource-symbol resource-tone-${r.tone} ${depleted?'depleted':''}`:undefined}>
    {visual.primitives.map(primitive)}
    {r&&<><text className="resource-code" textAnchor="middle" dominantBaseline="central" y={r.shape==='triangle'?.045:0}>{r.code}</text>{!identityOnly&&<><rect className="resource-stock-track" x="-.32" y=".39" width=".64" height=".08" rx=".025"/><rect className="resource-stock-fill" x="-.32" y=".39" width={.64*Math.max(0,Math.min(1,r.stock/r.capacity))} height=".08" rx=".025"/>{depleted&&<g className="resource-empty-badge"><circle cx=".33" cy="-.3" r=".135"/><text x=".33" y="-.3" textAnchor="middle" dominantBaseline="central">0</text></g>}</>}</>}
  </g>;
}
export function ResourceInspector({visual,paused}:{visual:Visual;paused:boolean}){
  const r=visual.resource;if(!r)return null;
  return <div className="resource-inspector"><div className="row between"><svg viewBox="-.6 -.6 1.2 1.2" width="44" height="44" aria-hidden="true"><VisualGlyph visual={visual} identityOnly/></svg><span className={`tag ${r.depleted?'amber':''}`}>{r.depleted?'Depleted':'Available'}</span></div><p className="resource-quantity"><strong>{r.stock}</strong><span> / {r.capacity} units left</span></p><div className={`resource-stock-meter resource-tone-${r.tone}`} role="meter" aria-label={`${r.typeName} remaining stock`} aria-valuemin={0} aria-valuemax={r.capacity} aria-valuenow={r.stock}><span style={{width:`${Math.max(0,Math.min(100,r.stock/r.capacity*100))}%`}}/></div>{r.depleted&&<p className="small-muted">{r.renewable===false?'This finite deposit is exhausted and does not replenish.':'This deposit is empty. It remains on the map and can replenish.'}</p>}{paused&&r.renewable!==false&&r.stock<r.capacity&&<p className="small-muted">Replenishment resumes when the server simulation advances.</p>}</div>;
}
