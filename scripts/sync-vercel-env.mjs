import {pathToFileURL} from 'node:url';

const settings=[
  ['OPENAI_API_KEY','sensitive'],
  ['DATABASE_URL','sensitive'],
  ['NEON_AUTH_COOKIE_SECRET','sensitive'],
  ['NEON_AUTH_BASE_URL','plain'],
  ['FIRST_SPARK_ADMIN_EMAILS','encrypted'],
];

export function deploymentConfig(env){
  const target=env.DEPLOY_ENVIRONMENT;
  if(!['production','preview'].includes(target))throw new Error('Choose the production or preview GitHub environment.');
  if(env.GITHUB_REF!=='refs/heads/main')throw new Error('Deployment is restricted to the reviewed main branch.');
  for(const key of ['VERCEL_TOKEN','VERCEL_ORG_ID','VERCEL_PROJECT_ID','OPENAI_API_KEY'])if(!env[key]?.trim())throw new Error(`Missing GitHub environment setting: ${key}.`);
  if(!/^team_[a-zA-Z0-9]+$/.test(env.VERCEL_ORG_ID)||!/^prj_[a-zA-Z0-9]+$/.test(env.VERCEL_PROJECT_ID))throw new Error('Invalid Vercel team or project identifier.');
  const entries=settings.filter(([key])=>env[key]?.trim()).map(([key,type])=>({key,type,value:env[key],target:[target],comment:'Managed from the matching GitHub environment.'}));
  return {target,entries};
}

export async function syncEnvironment(env,request=fetch){
  const {entries}=deploymentConfig(env);
  const url=new URL(`https://api.vercel.com/v10/projects/${env.VERCEL_PROJECT_ID}/env`);
  url.searchParams.set('teamId',env.VERCEL_ORG_ID);url.searchParams.set('upsert','true');
  const response=await request(url,{method:'POST',headers:{Authorization:`Bearer ${env.VERCEL_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify(entries),signal:AbortSignal.timeout(30_000)});
  // Responses may contain credentials. Never print or embed response bodies in errors.
  if(!response.ok)throw new Error(`Vercel environment synchronization failed (HTTP ${response.status}). Check token scope and environment permissions.`);
  const result=await response.json();
  if(result.error||(Array.isArray(result.errors)&&result.errors.length))throw new Error('Vercel rejected one or more environment settings. Review the selected environment and retry.');
  return entries.map(e=>e.key);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{const names=await syncEnvironment(process.env);console.log(`Synchronized ${names.length} settings from GitHub to Vercel ${process.env.DEPLOY_ENVIRONMENT}.`);}
  catch(error){console.error(error.message);process.exitCode=1;}
}
