import type {Primitive,Resource,ResourceShape,ResourceTone,ResourceType,Visual,World} from './types.ts';

export const MATERIAL_TYPE:ResourceType={id:'material',name:'Material',code:'M',shape:'circle',tone:'green'};
const shapes:ResourceShape[]=['circle','square','triangle','hexagon'];
const tones:ResourceTone[]=['green','amber','blue','violet','slate'];
function identityHash(id:string){let value=2166136261;for(const c of id)value=Math.imul(value^c.codePointAt(0)!,16777619)>>>0;return value;}
export function resourceIdentity(resource:Resource,catalog:ResourceType[]=[]){
  const id=resource.typeId?.trim()||MATERIAL_TYPE.id,definition=catalog.find(t=>t.id===id)||(id===MATERIAL_TYPE.id?MATERIAL_TYPE:undefined),hash=identityHash(id);
  const code=definition?.code?.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,3)||hash.toString(36).slice(-3).toUpperCase();
  return {typeId:id,typeName:definition?.name?.trim().slice(0,48)||`Resource ${id.slice(0,32)}`,code,shape:definition?.shape&&shapes.includes(definition.shape)?definition.shape:shapes[hash%shapes.length],tone:definition?.tone&&tones.includes(definition.tone)?definition.tone:tones[hash%tones.length]};
}
function outline(shape:ResourceShape):Primitive{
  const role='resource' as const;
  if(shape==='square')return {kind:'rect',x:-.3,y:-.3,width:.6,height:.6,role};
  if(shape==='triangle')return {kind:'polygon',points:[[0,-.35],[.35,.28],[-.35,.28]],role};
  if(shape==='hexagon')return {kind:'polygon',points:[[0,-.35],[.3,-.175],[.3,.175],[0,.35],[-.3,.175],[-.3,-.175]],role};
  return {kind:'circle',x:0,y:0,radius:.32,role};
}
export function describeResource(w:World,r:Resource):Visual{
  const identity=resourceIdentity(r,w.resourceTypes),capacity=20,depleted=r.stock===0,renewable=!w.economy||r.typeId==='fiber',next=renewable&&r.stock<capacity?Math.max(0,w.nextRegeneration-w.turn):null;
  const label=`${identity.typeName} ${r.id.match(/^resource-(\d+)/)?.[1]||r.id.match(/\d+$/)?.[0]||`at ${r.x}, ${r.y}`}`;
  return {id:r.id,label,kind:'Resource',x:r.x,y:r.y,width:1,height:1,revision:w.turn,primitives:[outline(identity.shape)],resource:{...identity,stock:r.stock,capacity,depleted,nextRegeneration:next,renewable},properties:[
    {label:'Type',value:`${identity.typeName} (${identity.code})`},
    {label:'Status',value:depleted?(renewable?'Depleted — replenishes over time':'Depleted — finite deposit'):'Available'},
    {label:'Remaining',value:`${r.stock} / ${capacity} units`},
    {label:'Next replenishment',value:!renewable?'Does not replenish':next===null?'At capacity':next===0?'On the next simulation turn':`In ${next} simulation turn${next===1?'':'s'}`},
    {label:'Regeneration',value:renewable?`+1 every ${w.config.regeneration} simulation turns`:'None · finite deposit'},
    ...(r.discoveredAt!==undefined?[{label:'Discovered',value:`Turn ${r.discoveredAt} · deposit generation ${r.generation}`}]:[]),
    ...(!renewable&&w.economy?.renewal?[{label:'World prospecting',value:`Checks for a new deposit in ${Math.max(0,w.economy.renewal.nextTurn-w.turn)} turns; this deposit does not refill`}]:[]),
    {label:'Position',value:`${r.x}, ${r.y}`},
  ]};
}
