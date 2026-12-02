export type MapPress={id:number;x:number;y:number;entityId:string|null;moved:boolean};
// Pointer capture may retarget pointerup to the SVG. Selection uses the pressed entity.
export function mapTap(press:MapPress|null,end:{id:number;x:number;y:number},multiTouch:boolean):string|null{
  return press&&press.id===end.id&&!press.moved&&!multiTouch&&Math.hypot(end.x-press.x,end.y-press.y)<=6?press.entityId:null;
}
