import {PGlite} from '@electric-sql/pglite';
import {SqlStore} from '../db/store.ts';
import {readFileSync,readdirSync} from 'node:fs';
import {gameApi} from '../game/api.ts';
async function database(){
  const pg=new PGlite();
  for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort())await pg.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));
  const store=new SqlStore((sql,args)=>pg.query(sql,args),statements=>pg.transaction(async tx=>{for(const s of statements)await tx.query(s.sql,s.values);}));
  store.close=()=>pg.close();return store;
}
export async function fixture(extra={}){const DB=await database(),jobs=[];const request=async(path,body,who='owner',headers={},emailVerified=true)=>{const req=new Request('https://spark.test/api/game'+path,{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json','Origin':'https://spark.test'}),...headers},body:body===undefined?undefined:JSON.stringify(body)});const env={...extra,DB,FIRST_SPARK_ADMIN_EMAILS:'owner@example.test',user:who?{id:who,email:who+'@example.test',emailVerified}:null};const res=await gameApi(req,env,{waitUntil:p=>jobs.push(p)});return {status:res.status,data:await res.json()};};return {DB,jobs,request};}

