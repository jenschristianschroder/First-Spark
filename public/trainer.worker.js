import {trainEpoch, validateModel} from './policy.mjs';
let cancelled = false;
self.onmessage = async ({data}) => {
  if (data.type === 'stop') { cancelled = true; return; }
  if (data.type !== 'train') return;
  cancelled=false;
  try {
    const model=validateModel(data.model), examples=data.examples;
    if (!Array.isArray(examples) || !examples.length || examples.length>200) throw new Error('Save between 1 and 200 examples before training.');
    if (examples.some(e => !Array.isArray(e.input) || e.input.length!==39 || e.input.some(v => !Number.isFinite(v)) || !Number.isInteger(e.action) || e.action<0 || e.action>7)) throw new Error('Invalid saved examples.');
    const started=performance.now(), epochs=240;
    for(let epoch=0;epoch<epochs;epoch++) {
      const metrics=trainEpoch(model,examples,0.035,model.seed+model.epochs);
      if(epoch%8===0) {
        self.postMessage({type:'progress',percent:Math.round((epoch+1)/epochs*100),metrics,model,elapsed:performance.now()-started});
        await new Promise(resolve => setTimeout(resolve,0));
      }
      if(cancelled || performance.now()-started>=55000) break;
    }
    self.postMessage({type:'complete',model,elapsed:performance.now()-started,stopped:cancelled});
  } catch(error) { self.postMessage({type:'error',message:error.message}); }
};
