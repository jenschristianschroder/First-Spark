import {generateText,Output} from 'ai';
import {gateway} from '@ai-sdk/gateway';
import {openai} from '@ai-sdk/openai';
import {BRIEFING_SYSTEM,interpretationSchema} from './briefing.ts';
import type {BriefingGenerator} from './briefing.ts';
export const interpretBriefing:BriefingGenerator=async(text,limits,signal)=>{
  const direct=Boolean(process.env.OPENAI_API_KEY),model='gpt-6-luna';
  const result=await generateText({model:direct?openai(model):gateway(`openai/${model}`),system:BRIEFING_SYSTEM,prompt:JSON.stringify({limits,playerText:text}),output:Output.object({schema:interpretationSchema}),maxOutputTokens:900,reasoning:'low',maxRetries:0,abortSignal:signal,providerOptions:direct?{openai:{store:false}}:{gateway:{only:['openai']},openai:{store:false}}});
  return {interpretation:result.output,model,inputTokens:result.usage.inputTokens??0,outputTokens:result.usage.outputTokens??0};
};
