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

export function runVercelTask(task,env=process.env,execute=execFileSync){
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
  if(target==='production')invoke(['promote',url,'--yes','--scope',env.VERCEL_ORG_ID]);
  if(target==='preview'&&env.PREVIEW_ALIAS){
    if(env.PREVIEW_ALIAS!=='first-spark-preview-jcschrod.vercel.app')throw new Error('Unexpected preview alias; configure its Neon trusted origin before changing it.');
    invoke(['alias','set',url,env.PREVIEW_ALIAS,'--scope',env.VERCEL_ORG_ID]);
    return 'https://'+env.PREVIEW_ALIAS;
  }
  return url;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const url=runVercelTask(process.argv[2]);
    if(url){
      if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,`url=${url}\n`);
      if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,`Deployed **${process.env.DEPLOY_ENVIRONMENT}**: [Open First Spark](${url})\n\nDatabase health check passed. World AI must be enabled explicitly in an admin test.\n`);
      console.log(`Verified deployment: ${url}`);
    }
  }catch{console.error('Vercel CI step failed. Review the preceding command status; production promotion requires a healthy staged deployment.');process.exitCode=1;}
}
