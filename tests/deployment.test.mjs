import test from 'node:test';
import assert from 'node:assert/strict';
import {writeFileSync,existsSync} from 'node:fs';
import {deploymentConfig,syncEnvironment} from '../scripts/sync-vercel-env.mjs';
import {deploymentUrl,runVercelTask} from '../scripts/vercel-ci.mjs';
const env={GITHUB_REF:'refs/heads/main',DEPLOY_ENVIRONMENT:'preview',VERCEL_TOKEN:'test-token',OPENAI_API_KEY:'test-openai',VERCEL_ORG_ID:'team_test',VERCEL_PROJECT_ID:'prj_test'};

test('CI sync only copies supplied runtime settings into the selected environment',async()=>{
  let sent;const names=await syncEnvironment({...env,DATABASE_URL:'test-database',DATABASE_URL_UNPOOLED:'migration-only'},async(url,request)=>{sent={url:String(url),request};return Response.json({created:[]});});
  assert.deepEqual(names,['OPENAI_API_KEY','DATABASE_URL']);const entries=JSON.parse(sent.request.body);assert.ok(entries.every(e=>e.type==='sensitive'&&e.target.join()==='preview'));assert.ok(!sent.request.body.includes('test-token'));assert.ok(!sent.request.body.includes('migration-only'));assert.match(sent.url,/upsert=true/);
  for(const bad of [{DEPLOY_ENVIRONMENT:'development'},{GITHUB_REF:'refs/pull/1/merge'},{OPENAI_API_KEY:''},{VERCEL_TOKEN:''}])assert.throws(()=>deploymentConfig({...env,...bad}));
  await assert.rejects(()=>syncEnvironment(env,async()=>Response.json({secret:'never echo this'},{status:403})),/HTTP 403/);
});
const healthyExecute=(_cmd,args)=>{
  if(args[0]==='curl')writeFileSync(args[args.indexOf('--output')+1],'{"status":"ready"}');
  return args[0]==='deploy'?'https://first-spark-test.vercel.app\n':'CLI diagnostic output';
};
function releaseApi(calls,target='production',projectId='prj_test'){
  return async(url,options)=>{
    calls.push({url:String(url),...options});
    if(options.method==='POST')return new Response(null,{status:202});
    if(url.pathname.startsWith('/v4/aliases/'))return Response.json({deploymentId:'dpl_test'});
    return Response.json({id:'dpl_test',projectId,readyState:'READY',target});
  };
}
test('production is only promoted after healthy staging in the configured project',async()=>{
  const commands=[],requests=[];
  assert.equal(await runVercelTask('release',{...env,DEPLOY_ENVIRONMENT:'production'},(_cmd,args)=>{commands.push(args);return healthyExecute(_cmd,args);},releaseApi(requests)),'https://first-spark-jcschrod.vercel.app');
  assert.ok(commands[0].includes('--skip-domain'));
  assert.equal(existsSync(commands[1][commands[1].indexOf('--output')+1]),false);
  assert.ok(requests.some(r=>r.method==='POST'&&new URL(r.url).pathname==='/v10/projects/prj_test/promote/dpl_test'));
  assert.ok(requests.every(r=>new URL(r.url).searchParams.get('teamId')==='team_test'));
  for(const response of ['{"status":"unavailable"}','<html>Authentication required</html>']){
    const rejected=[];
    await assert.rejects(()=>runVercelTask('release',{...env,DEPLOY_ENVIRONMENT:'production'},(_cmd,args)=>{if(args[0]==='curl')writeFileSync(args[args.indexOf('--output')+1],response);return args[0]==='deploy'?'https://first-spark-test.vercel.app':'{"status":"ready"}';},releaseApi(rejected)));
    assert.equal(rejected.length,0);
  }
  for(const [target,projectId] of [[null,'prj_test'],['production','prj_other']]){
    const rejected=[];
    await assert.rejects(()=>runVercelTask('release',{...env,DEPLOY_ENVIRONMENT:'production'},healthyExecute,releaseApi(rejected,target,projectId)));
    assert.ok(!rejected.some(r=>r.method==='POST'));
  }
  for(const url of ['http://first-spark.vercel.app','https://vercel.app.attacker.test','https://a.vercel.app/extra','https://u:p@a.vercel.app'])assert.throws(()=>deploymentUrl(url));
});
test('preview uses the scoped alias API without a user-profile lookup',async()=>{
  const requests=[];
  assert.equal(await runVercelTask('release',{...env,PREVIEW_ALIAS:'first-spark-preview-jcschrod.vercel.app'},healthyExecute,releaseApi(requests,null)),'https://first-spark-preview-jcschrod.vercel.app');
  const assigned=requests.find(r=>r.method==='POST');
  assert.equal(new URL(assigned.url).pathname,'/v2/deployments/dpl_test/aliases');
  assert.equal(new URL(assigned.url).searchParams.get('teamId'),'team_test');
  assert.deepEqual(JSON.parse(assigned.body),{alias:'first-spark-preview-jcschrod.vercel.app'});
  assert.ok(!requests.some(r=>new URL(r.url).pathname.includes('/user')));
});
test('build uses GitHub runtime overrides without exposing the deployment token',async()=>{
  let invoked;await runVercelTask('build',{...env,GH_NEON_AUTH_COOKIE_SECRET:'test-cookie'},(_cmd,args,options)=>invoked={args,options});assert.equal(invoked.options.env.NEON_AUTH_COOKIE_SECRET,'test-cookie');assert.equal(invoked.options.env.VERCEL_TOKEN,undefined);assert.equal(invoked.options.env.GH_NEON_AUTH_COOKIE_SECRET,undefined);
});
