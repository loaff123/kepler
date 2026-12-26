import {trajectory,controls,mse,N} from './math.mjs';
export const library=[];
for(let i=0;i<11;i++)for(let j=0;j<7;j++){
 const k=.8+i*.1,d=.1+j*.05;
 library.push([k,d,0,0,0],[0,d,0,0,k]);
 for(const h of [.2,.35,.5,.65,.8])library.push([k,d,h,0,0],[k,d,0,h,0]);
}
const cache=new Map();
function curves(a){
 const key=String(a);if(!cache.has(key))cache.set(key,library.map(c=>trajectory(c,a)));
 return cache.get(key);
}
export function ingest(loss,{action,y,...rest}){
 if(Object.keys(rest).length||y.length!==N||!y.every(Number.isFinite))throw Error('invalid observation');
 const pred=curves(action);
 return library.map((_,i)=>(loss?.[i]||0)+mse(pred[i],y));
}
export function fit(loss,n,linear=false){
 let best=Infinity,id=-1;
 for(let i=0;i<loss.length;i++){
  if(linear&&i%12)continue;
  if(loss[i]<best){best=loss[i];id=i}
 }
 if(id<0)throw Error('no fit');
 // Bounded residual floor acknowledges grid approximation. This is a heuristic ensemble.
 const scale=Math.max(.00018,best/n)*.2;
 const ranks=loss.map((x,i)=>[x,i]).sort((a,b)=>a[0]-b[0]);
 const members=ranks.slice(0,32).map(([x,i])=>({i,w:Math.exp((best-x)/scale)}));
 const total=members.reduce((s,m)=>s+m.w,0);let mass=0;
 for(const m of members){m.w/=total;if(support(library[m.i])===support(library[id]))mass+=m.w}
 const rms=Math.sqrt(best/n);
 return {id,c:library[id],members,mass,rms,abstain:rms>.065?'residual':mass<.72?'ambiguous':null};
}
export const support=c=>c.map((x,i)=>x?i:'').join(',');
export const policies=['grid','random','repeat','disagreement','coverage','ablation'];
const design=[13,6,0,9,4];
export function distance(a,b){return Math.hypot((a[0]-b[0])/3.2,(a[1]-b[1])/2.4)}
export function acquire(policy,fit,old,rand){
 if(policy==='grid')return design[old.length];
 if(policy==='repeat')return design[0];
 if(policy==='random')return Math.floor(controls.length*rand());
 if(!policies.includes(policy))throw Error('unknown policy');
 let best=-1,choice=-1;
 for(let j=0;j<controls.length;j++){
  const a=controls[j],ys=curves(a),mu=new Float64Array(N);
  const ensemble=policy==='disagreement'?fit.members.map(m=>({i:m.i,w:1/fit.members.length})):fit.members;
  let variance=0;
  for(const {i,w} of ensemble)for(let t=0;t<N;t++)mu[t]+=ys[i][t]*w;
  for(const {i,w} of ensemble)variance+=w*mse(mu,ys[i]);
  const gap=Math.min(1,...old.map(id=>distance(a,controls[id])));
  let score=Math.sqrt(variance);
  if(policy!=='disagreement')score=Math.log1p(score/Math.max(.01,fit.rms));
  if(policy==='coverage')score+=.35*gap;
  if(score>best){best=score;choice=j}
 }
 return choice;
}
