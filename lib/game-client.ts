import type {Model,Run,Visual} from '../game/types';
export type GameView=Run&{visuals:Visual[];legalActions:boolean[];observation:number[]};
export type ModelInfo={id:string;label:string;examples:number;created_at:number};
export type Bootstrap={userId:string;admin:boolean;profile:{baseline_id:string;active_model_id:string;homeRunId:string};models:ModelInfo[];runs:{id:string;name:string;mode:string;status:string;pace:number;horizon:number}[];baseline:Model;active:Model};
export class ApiError extends Error {constructor(public status:number,message:string){super(message);}}
export async function gameRequest<T>(path:string,body?:unknown):Promise<T>{
  const r=await fetch('/api/game'+path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  const data=await r.json() as T&{error?:string};if(!r.ok)throw new ApiError(r.status,data.error||'Request failed.');return data;
}
