import {learnFromExperience,validateGoalPolicy} from './goal-policy.mjs';
self.onmessage=({data})=>{
  try{const policy=learnFromExperience(validateGoalPolicy(data.policy),data.transitions);self.postMessage({policy,batchId:data.batchId});}
  catch(error){self.postMessage({error:error instanceof Error?error.message:'Practice training failed.'});}
};
