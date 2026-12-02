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
test('production is only promoted after staged deployment health passes',()=>{
  const calls=[];const execute=(_cmd,args)=>{calls.push(args);if(args[0]==='curl')writeFileSync(args[args.indexOf('--output')+1],'{"status":"ready"}');return args[0]==='deploy'?'https://first-spark-test.vercel.app\n':'CLI diagnostic output';};
  assert.equal(runVercelTask('release',{...env,DEPLOY_ENVIRONMENT:'production'},execute),'https://first-spark-test.vercel.app');assert.ok(calls[0].includes('--skip-domain'));assert.equal(calls[2][0],'promote');
  assert.deepEqual(calls[2].slice(-2),['--scope','team_test']);
  assert.equal(existsSync(calls[1][calls[1].indexOf('--output')+1]),false);
  for(const response of ['{"status":"unavailable"}','<html>Authentication required</html>']){
    const rejected=[];assert.throws(()=>runVercelTask('release',{...env,DEPLOY_ENVIRONMENT:'production'},(_cmd,args)=>{rejected.push(args);if(args[0]==='curl')writeFileSync(args[args.indexOf('--output')+1],response);return args[0]==='deploy'?'https://first-spark-test.vercel.app':'{"status":"ready"}';}));assert.ok(!rejected.some(args=>args[0]==='promote'));
  }
  for(const url of ['http://first-spark.vercel.app','https://vercel.app.attacker.test','https://a.vercel.app/extra','https://u:p@a.vercel.app'])assert.throws(()=>deploymentUrl(url));
});
test('preview alias is assigned in the configured Vercel team',()=>{
  const calls=[];
  runVercelTask('release',{...env,PREVIEW_ALIAS:'first-spark-preview-jcschrod.vercel.app'},(_cmd,args)=>{
    calls.push(args);
    if(args[0]==='curl')writeFileSync(args[args.indexOf('--output')+1],'{"status":"ready"}');
    return args[0]==='deploy'?'https://first-spark-test.vercel.app':'';
  });
  assert.deepEqual(calls.at(-1),['alias','set','https://first-spark-test.vercel.app','first-spark-preview-jcschrod.vercel.app','--scope','team_test']);
});
test('build uses GitHub runtime overrides without exposing the deployment token',()=>{
  let invoked;runVercelTask('build',{...env,GH_NEON_AUTH_COOKIE_SECRET:'test-cookie'},(_cmd,args,options)=>invoked={args,options});assert.equal(invoked.options.env.NEON_AUTH_COOKIE_SECRET,'test-cookie');assert.equal(invoked.options.env.VERCEL_TOKEN,undefined);assert.equal(invoked.options.env.GH_NEON_AUTH_COOKIE_SECRET,undefined);
});
