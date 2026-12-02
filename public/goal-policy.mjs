// Shared learning math only. All experience comes from authoritative server simulations.
import {random} from './policy.mjs';
export const GOAL_POLICY_VERSION='spark-goal-q-v2';
export const MAX_GOAL_STATES=4096;
/** @typedef {{version:string,updates:number,q:Record<string,number[]>}} GoalPolicy */
/** @typedef {{state:string,action:number,reward:number,nextState:string,legal:boolean[],terminal:boolean}} Transition */
/** @returns {GoalPolicy} */
export function createGoalPolicy(){return {version:GOAL_POLICY_VERSION,updates:0,q:{}};}
export function validateGoalPolicy(value){
  if(!value||value.version!==GOAL_POLICY_VERSION||!Number.isInteger(value.updates)||value.updates<0||value.updates>100000||!value.q||typeof value.q!=='object'||Array.isArray(value.q)||Object.keys(value.q).length>MAX_GOAL_STATES)throw new Error('Invalid instruction policy.');
  for(const [key,row] of Object.entries(value.q)){
    const parts=key.split(':').map(Number),limits=[3,2,2,4,15,15,2,2];
    if(!/^\d+(?::\d+){7}$/.test(key)||parts.some((n,i)=>!Number.isInteger(n)||n<0||n>limits[i])||!Array.isArray(row)||row.length!==8||row.some(v=>typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>1000))throw new Error('Invalid instruction policy values.');
  }
  return /** @type {GoalPolicy} */ (value);
}
/** @param {GoalPolicy} policy @param {string} state @param {boolean[]} legal */
export function chooseGoalAction(policy,state,legal,seed,explore=false){
  return selectGoalAction(policy,state,legal,seed,explore).action;
}
/** @param {GoalPolicy} policy @param {string} state @param {boolean[]} legal */
export function selectGoalAction(policy,state,legal,seed,explore=false,recover=false){
  const rng=random(seed),choices=legal.flatMap((ok,i)=>ok?[i]:[]);if(!choices.length)return {action:7,exploring:false};
  const row=policy.q[state]||Array(8).fill(0);
  const epsilon=recover?1:explore?Math.max(.12,.4-policy.updates/16000):policy.updates===0?1:.03;
  if(rng()<epsilon)return {action:choices[Math.floor(rng()*choices.length)],exploring:true};
  const best=Math.max(...choices.map(i=>row[i])),ties=choices.filter(i=>row[i]>=best-1e-8);
  return {action:ties[Math.floor(rng()*ties.length)],exploring:false};
}
/** @param {GoalPolicy} input @param {Transition[]} transitions @returns {GoalPolicy} */
export function learnFromExperience(input,transitions){
  const policy=structuredClone(input);
  for(const t of transitions){
    const row=policy.q[t.state]??=Array(8).fill(0),next=policy.q[t.nextState]||Array(8).fill(0);
    const allowed=next.filter((_,i)=>t.legal[i]);const future=t.terminal||!allowed.length?0:Math.max(...allowed);
    row[t.action]=Math.round((row[t.action]+.22*(t.reward+.88*future-row[t.action]))*1e8)/1e8;
    policy.updates++;
  }
  if(Object.keys(policy.q).length>MAX_GOAL_STATES)throw new Error('Practice policy reached its state limit.');
  return policy;
}
