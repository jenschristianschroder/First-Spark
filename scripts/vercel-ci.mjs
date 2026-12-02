import {execFileSync} from 'node:child_process';
import {appendFileSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

export function deploymentUrl(value){
  const text=value.trim(),url=new URL(text);
  if(url.protocol!=='https:'||url.origin!==text||!url.hostname.endsWith('.vercel.app')||url.username||url.password)throw new Error('The deployment command did not return an expected Vercel URL.');
  return text;
}

export async function publishDeployment(url,target,env,request=fetch){
  const api=async(path,method='GET',body)=>{
    const endpoint=new URL(path,'https://api.vercel.com');endpoint.searchParams.set('teamId',env.VERCEL_ORG_ID);
    const response=await request(endpoint,{method,headers:{Authorization:`Bearer ${env.VERCEL_TOKEN}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15_000)});
    if(!response.ok)throw new Error(`Vercel release API returned HTTP ${response.status}.`);
    const text=await response.text();return text?JSON.parse(text):null;
  };
  const deployment=await api(`/v13/deployments/${encodeURIComponent(new URL(url).hostname)}`);
  if((deployment.projectId??deployment.project?.id)!==env.VERCEL_PROJECT_ID||deployment.readyState!=='READY')throw new Error('The release deployment must be ready and belong to the configured project.');
  if(target==='preview'){
    if(env.PREVIEW_ALIAS!=='first-spark-preview-jcschrod.vercel.app')throw new Error('Unexpected preview alias; configure its Neon trusted origin before changing it.');
    await api(`/v2/deployments/${encodeURIComponent(deployment.id)}/aliases`,'POST',{alias:env.PREVIEW_ALIAS});
    return 'https://'+env.PREVIEW_ALIAS;
  }
  if(deployment.target!=='production')throw new Error('Production promotion requires a production build.');
  await api(`/v10/projects/${encodeURIComponent(env.VERCEL_PROJECT_ID)}/promote/${encodeURIComponent(deployment.id)}`,'POST');
  const alias='first-spark-jcschrod.vercel.app',deadline=Date.now()+60_000;
  do{
    const released=await api(`/v4/aliases/${alias}`);
    if((released.deploymentId??released.deployment?.id)===deployment.id)return 'https://'+alias;
    await new Promise(resolve=>setTimeout(resolve,2_000));
  }while(Date.now()<deadline);
  throw new Error('Production promotion was requested but its domain assignment is not yet confirmed.');
}

export async function runVercelTask(task,env=process.env,execute=execFileSync,request=fetch){
  const target=env.DEPLOY_ENVIRONMENT;
  if(!['preview','production'].includes(target)||env.GITHUB_REF!=='refs/heads/main')throw new Error('Deployments require main and an explicit preview or production target.');
  if(task==='build'){
    const buildEnv={...env};
    for(const key of ['DATABASE_URL','NEON_AUTH_BASE_URL','NEON_AUTH_COOKIE_SECRET']){
      if(env[`GH_${key}`])buildEnv[key]=env[`GH_${key}`];
      delete buildEnv[`GH_${key}`];
    }
    delete buildEnv.VERCEL_TOKEN;
    execute('vercel',['build',...(target==='production'?['--prod']:[])],{stdio:'inherit',env:buildEnv});
    return;
  }
  if(task!=='release')throw new Error('Unknown Vercel CI task.');
  const invoke=args=>execute('vercel',args,{encoding:'utf8',stdio:['ignore','pipe','inherit'],env});
  const url=deploymentUrl(invoke(['deploy','--prebuilt','--yes',...(target==='production'?['--prod','--skip-domain']:[])]));
  // CLI stdout may contain diagnostics. Parse curl's response file, never the CLI transcript.
  const healthDir=mkdtempSync(join(tmpdir(),'first-spark-health-'));
  let health;
  try{
    const healthFile=join(healthDir,'response.json');
    invoke(['curl',url+'/api/health','--yes','--','--silent','--show-error','--fail','--max-time','30','--retry','2','--output',healthFile]);
    health=JSON.parse(readFileSync(healthFile,'utf8'));
  }finally{rmSync(healthDir,{recursive:true,force:true});}
  if(health.status!=='ready')throw new Error('Deployment database health check failed; production was not promoted.');
  // Team API calls avoid the CLI alias/promote user-profile lookup for scoped tokens.
  return publishDeployment(url,target,env,request);
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const url=await runVercelTask(process.argv[2]);
    if(url){
      if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,`url=${url}\n`);
      if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,`Deployed **${process.env.DEPLOY_ENVIRONMENT}**: [Open First Spark](${url})\n\nDatabase health check passed. World AI must be enabled explicitly in an admin test.\n`);
      console.log(`Verified deployment: ${url}`);
    }
  }catch{console.error('Vercel CI step failed. Review the preceding command status; production promotion requires a healthy staged deployment.');process.exitCode=1;}
}
