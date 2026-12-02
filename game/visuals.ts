import {agentEffects} from './engine.ts';
import type {World,Visual} from './types.ts';
export function describeWorld(w:World):Visual[] {
  return [
    {id:'depot',label:'Home depot',kind:'Depot',...w.depot,width:1,height:1,revision:w.turn,primitives:[{kind:'rect',x:-.34,y:-.34,width:.68,height:.68,role:'depot'},{kind:'line',points:[[-.16,0],[.16,0]],role:'depot'},{kind:'line',points:[[0,-.16],[0,.16]],role:'depot'}],properties:[{label:'Purpose',value:'Deposit carried resources'},{label:'Position',value:`${w.depot.x}, ${w.depot.y}`}]},
    ...w.resources.map(r=>({id:r.id,label:`Resource ${r.id.split('-')[1]}`,kind:'Resource',x:r.x,y:r.y,width:1,height:1,revision:w.turn,primitives:[{kind:'circle' as const,x:0,y:0,radius:.29,role:'resource' as const},{kind:'circle' as const,x:0,y:0,radius:.07,role:'resource' as const}],properties:[{label:'Stock',value:`${r.stock} / 20`},{label:'Regeneration',value:`1 every ${w.config.regeneration} turns`},{label:'Position',value:`${r.x}, ${r.y}`}]})),
    ...w.hazards.map((h,i)=>({id:`hazard-${i}`,label:`Hazard ${i+1}`,kind:'Hazard',...h,width:1,height:1,revision:w.turn,primitives:[{kind:'polygon' as const,points:[[-.34,-.28],[.28,-.34],[.34,.25],[-.25,.34]],role:'hazard' as const}],properties:[{label:'On entry',value:`−${w.config.hazardCost} energy`},{label:'Position',value:`${h.x}, ${h.y}`}]})),
    ...w.agents.map((a,i)=>({id:a.id,label:i===0?'Spark':`Test agent ${i+1}`,kind:'Agent',x:a.x,y:a.y,width:.8,height:.8,revision:w.turn,primitives:[{kind:'polygon' as const,points:[[0,-.25],[.22,0],[0,.25],[-.22,0]],role:'agent' as const}],properties:[{label:'Energy',value:`${a.energy} / ${agentEffects(a).maxEnergy}`},{label:'Cargo',value:`${a.cargo} / ${a.capacity}`},{label:'Delivered',value:String(a.delivered)},{label:'Status',value:a.recovery?`Recovering · ${a.recovery} turns`:'Ready'},{label:'Position',value:`${a.x}, ${a.y}`}]}))
  ];
}
export function syntheticVisuals(size:number,dense=false):Visual[] {
  const n=dense?50:10,parts=dense?40:20;
  return Array.from({length:n},(_,i)=>({id:`fixture-${i}`,label:`Assembly ${String(i+1).padStart(3,'0')}`,kind:i%2?'Unfamiliar entity':'Composite structure',x:1+(i%10)*(size-2)/10,y:1+Math.floor(i/10)*(size-2)/5,width:1.6,height:1.2,revision:1,synthetic:true,primitives:Array.from({length:parts},(_,j)=>({kind:j%3===0?'circle' as const:'line' as const,x:(j%5)*.2-.4,y:Math.floor(j/5)*.2-.4,radius:.06,points:[[((j%5)*.2-.4),(Math.floor(j/5)*.2-.4)],[(((j+1)%5)*.2-.4),(Math.floor((j+1)/5)*.2-.4)]],role:'structure' as const})),properties:[{label:'Source',value:'Synthetic display fixture'},{label:'Parts',value:String(parts)},{label:'Behavior',value:'No simulated function'},{label:'Renderer',value:'Generic geometry; no dedicated artwork'}]}));
}
