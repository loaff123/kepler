import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {trajectory,controls,dt,mse} from '../src/math.mjs';
import {families,levels,sensor,instance} from '../src/plant.mjs';
import {library,policies,ingest,fit} from '../src/infer.mjs';
import {episode,holdout} from '../src/run.mjs';
const c=[1.4,.25,0,0,0,0],a=[1.5,.8],w=Math.sqrt(c[0]-(c[1]/2)**2);
const exact=t=>Math.exp(-c[1]*t/2)*(a[0]*Math.cos(w*t)+(a[1]+c[1]*a[0]/2)/w*Math.sin(w*t));
const max=(x,y)=>Math.max(...x.map((v,i)=>Math.abs(v-y[i])));
let linear=max(trajectory(c,a,4),trajectory(c,a,4).map((_,i)=>exact(dt*i))),half=0;
assert(linear<1e-7);
for(const f of families)for(const act of controls){
 const {c}=instance(83,f,0);
 half=Math.max(half,max(trajectory(c,act,4),trajectory(c,act,8)));
}
assert(half<1e-5);
const q=instance(2,'drag',.04),A=sensor(q),B=sensor(q);
const sample=A(3);B(5);assert.deepEqual(sample,B(3));assert.notDeepEqual(A(3),sample);
assert.deepEqual(Object.keys(sample),['action','y']);
assert.throws(()=>ingest(null,{...sample,hidden:q.c}),/invalid observation/);
assert.throws(()=>ingest(null,{...sample,y:sample.y.map(()=>NaN)}));
assert.throws(()=>A(300));
assert.throws(()=>{sample.y[0]=0});
assert(holdout.every(a=>!controls.some(b=>String(a)===String(b))));
assert(!/plant|holdout|run\.mjs|sensor|seed|process|globalThis/i.test(readFileSync('src/infer.mjs','utf8')));
const truth=trajectory(c,a,2),loss=ingest(null,{action:a,y:truth});
assert(fit(loss,1).rms<1e-12);
const wrong=fit(ingest(null,{action:a,y:truth.map(x=>x+2)}),1);assert.equal(wrong.abstain,'residual');
const trial=episode(q,'coverage',123,true);
for(let j=0;j<5;j++)assert.deepEqual(trial.steps[j].locked,trajectory(trial.records[j].c,trial.steps[j].act));
assert.deepEqual(trial,episode(q,'coverage',123,true));
assert(!episode(instance(42,'outside',0),'grid',5).records[5].recovered);
const result={linear,half,library:library.length,policies,malformedRejected:true,hiddenRejected:true,locked:5};
writeFileSync('experiments/tests.json',JSON.stringify(result,null,2));console.log(result);
// A guard against selecting a model with the evaluation loss.
const obs=sensor(instance(410,'cubic',.04)),first=obs(-1),training=ingest(null,first);
const selected=fit(training,1),min=Math.min(...training);
assert.equal(training[selected.id],min);
const bad={...first,y:first.y.map(v=>v+.3)};
const refit=fit(ingest(null,bad),1);
assert.notEqual(refit.id,selected.id);
const same=instance(410,'cubic',0);
for(const sigma of levels.slice(1)){
 const a=sensor({...same,sigma})(5),clean=sensor(same)(5);
 assert(Math.sqrt(mse(a.y,clean.y))>sigma*.5);
}
console.log('Training loss selection and paired noise sensitivity passed');
