import {generateText,Output} from 'ai';
import {gateway} from '@ai-sdk/gateway';
import {openai} from '@ai-sdk/openai';
import {MAX_OUTPUT_TOKENS,MAX_PROMPT_BYTES,WORLD_AI_SYSTEM,proposalSchema,safeAiError} from './world-ai.ts';
import type {AiGenerator,AiAvailability} from './world-ai.ts';

export const generateWorldAI:AiGenerator=async(input,signal)=>{
  const prompt=JSON.stringify(input);
  if(new TextEncoder().encode(prompt+WORLD_AI_SYSTEM).byteLength>MAX_PROMPT_BYTES)throw new Error('World snapshot exceeds the request size budget.');
  const direct=Boolean(process.env.OPENAI_API_KEY);
  const result=await generateText({
    model:direct?openai(input.config.model):gateway(`openai/${input.config.model}`),
    system:WORLD_AI_SYSTEM,prompt,
    output:Output.object({schema:proposalSchema}),
    maxOutputTokens:MAX_OUTPUT_TOKENS,reasoning:'low',maxRetries:0,abortSignal:signal,
    providerOptions:direct?{openai:{store:false}}:{gateway:{only:['openai']},openai:{store:false}},
  });
  const metadata=result.steps.at(-1)?.providerMetadata?.gateway as {cost?:number|string;generationId?:string}|undefined;
  const cost=Number(metadata?.cost);
  return {proposal:result.output,model:input.config.model,provider:'openai',transport:direct?'direct':'gateway',inputTokens:result.usage.inputTokens??0,outputTokens:result.usage.outputTokens??0,costUsd:metadata?.cost!==undefined&&Number.isFinite(cost)&&cost>=0?cost:null,generationId:metadata?.generationId??null};
};

export async function worldAiAvailability():Promise<AiAvailability> {
  const transport=process.env.OPENAI_API_KEY?'direct':'gateway';
  try {
    if(transport==='direct') {
      const r=await fetch('https://api.openai.com/v1/models/gpt-6-luna',{headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`},signal:AbortSignal.timeout(10_000),cache:'no-store'});
      if(!r.ok)throw new Error(`OpenAI credentials: ${r.status}`);
    } else {
      const credits=await gateway.getCredits();
      if(Number(credits.balance)<=0)throw new Error('AI Gateway credits are empty.');
    }
    return {ready:true,transport,message:transport==='direct'?'OpenAI API credentials verified.':'OpenAI through Vercel AI Gateway. Deployment authentication is configured.'};
  } catch(error) { return {ready:false,transport,message:safeAiError(error)}; }
}
