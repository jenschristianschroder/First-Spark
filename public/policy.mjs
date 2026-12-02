// Shared, dependency-free model math. World rules never run in the browser.
export const INPUTS = 39;
export const HIDDEN = 32;
export const OUTPUTS = 8;
export const ARCHITECTURE = 'spark-mlp-39-32-8-v1';
export const ACTIONS = ['North', 'East', 'South', 'West', 'Gather', 'Deposit', 'Rest', 'Wait'];
export function random(seed) {
  let state = seed >>> 0;
  return () => { state += 0x6D2B79F5; let t = state; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function createModel(seed = 1) {
  const rng = random(seed);
  const weights = (n, scale) => Array.from({length:n}, () => (rng() * 2 - 1) * scale);
  return { architecture: ARCHITECTURE, seed, epochs: 0, examples: 0, w1: weights(INPUTS * HIDDEN, Math.sqrt(6 / (INPUTS + HIDDEN))), b1: Array(HIDDEN).fill(0), w2: weights(HIDDEN * OUTPUTS, Math.sqrt(6 / (HIDDEN + OUTPUTS))), b2: Array(OUTPUTS).fill(0) };
}
export function validateModel(model) {
  if (!model || model.architecture !== ARCHITECTURE) throw new Error('Unsupported model architecture.');
  for (const [key, count] of Object.entries({w1: INPUTS * HIDDEN, b1: HIDDEN, w2: HIDDEN * OUTPUTS, b2: OUTPUTS})) {
    if (!Array.isArray(model[key]) || model[key].length !== count || model[key].some(v => typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 100)) throw new Error('Invalid model weights.');
  }
  return model;
}
export function forward(model, input) {
  const h = new Float64Array(HIDDEN), logits = new Float64Array(OUTPUTS);
  for (let j = 0; j < HIDDEN; j++) {
    let v = model.b1[j];
    for (let i = 0; i < INPUTS; i++) v += input[i] * model.w1[i * HIDDEN + j];
    h[j] = Math.tanh(v);
  }
  for (let k = 0; k < OUTPUTS; k++) {
    let v = model.b2[k];
    for (let j = 0; j < HIDDEN; j++) v += h[j] * model.w2[j * OUTPUTS + k];
    logits[k] = v;
  }
  const max = Math.max(...logits), probs = Array.from(logits, v => Math.exp(v - max)), total = probs.reduce((a,b) => a+b,0);
  return {h, probs: probs.map(v => v / total)};
}
export function chooseAction(model, input, legal) {
  const {probs} = forward(model, input);
  let best = 7, score = -Infinity;
  for (let k = 0; k < OUTPUTS; k++) if (legal[k] && probs[k] > score) { best = k; score = probs[k]; }
  return best;
}
export function trainEpoch(model, examples, rate = 0.035, seed = 1) {
  const rng = random(seed), order = examples.map((_,i) => i);
  for (let i = order.length-1; i > 0; i--) { const j = Math.floor(rng() * (i+1)); [order[i],order[j]]=[order[j],order[i]]; }
  let loss = 0, correct = 0;
  for (const idx of order) {
    const {input, action} = examples[idx], {h,probs} = forward(model,input);
    loss -= Math.log(Math.max(1e-9,probs[action]));
    if (probs.indexOf(Math.max(...probs)) === action) correct++;
    const d2 = probs.map((p,k) => p-(k===action ? 1 : 0)), d1 = new Float64Array(HIDDEN);
    for (let j=0;j<HIDDEN;j++) { let v=0; for(let k=0;k<OUTPUTS;k++) v+=d2[k]*model.w2[j*OUTPUTS+k]; d1[j]=v*(1-h[j]*h[j]); }
    for(let j=0;j<HIDDEN;j++) for(let k=0;k<OUTPUTS;k++) model.w2[j*OUTPUTS+k]-=rate*d2[k]*h[j];
    for(let k=0;k<OUTPUTS;k++) model.b2[k]-=rate*d2[k];
    for(let i=0;i<INPUTS;i++) for(let j=0;j<HIDDEN;j++) model.w1[i*HIDDEN+j]-=rate*d1[j]*input[i];
    for(let j=0;j<HIDDEN;j++) model.b1[j]-=rate*d1[j];
  }
  model.epochs++; model.examples=examples.length;
  return {loss:loss/examples.length, accuracy:correct/examples.length};
}
