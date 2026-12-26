import {random,controls,trajectory,mse} from './math.mjs';
import {ingest,fit,acquire,distance,support} from './infer.mjs';
import {sensor} from './plant.mjs';
export const holdout=[[-1.42,.75],[.63,-.88],[1.51,.23],[-.45,-.97]];
export function score(c,truth){
 return truth.reduce((sum,y,i)=>sum+Math.sqrt(mse(y,trajectory(c,holdout[i])))/Math.max(.05,Math.sqrt(y.reduce((s,x)=>s+x*x,0)/y.length)),0)/truth.length;
}
export function episode(system,policy,policySeed,detail=false){
 const read=sensor(system),rand=random(policySeed),actions=[],steps=[],records=[];
 let loss=ingest(null,read(-1));
 for(let b=0;b<=5;b++){
  const current=fit(loss,b+1),linear=fit(loss,b+1,true);
  const {c,rms,mass,abstain}=current;
  records.push({b,c,rms,mass,abstain,linear:linear.c});
  if(b===5)break;
  const id=acquire(policy,current,actions,rand),act=controls[id];
  const locked=Object.freeze(trajectory(c,act));
  const {y,action}=read(id);
  steps.push({id,act,gap:Math.min(1,...actions.map(j=>distance(controls[j],act))),preRMSE:Math.sqrt(mse(locked,y)),...(detail?{locked,y}:{})});
  loss=ingest(loss,{y,action});actions.push(id);
 }
 // Final scoring happens only after collection has ended.
 const truth=holdout.map(a=>trajectory(system.c,a,4));
 for(const r of records){
  r.error=score(r.c,truth);r.linearError=score(r.linear,truth);
  r.recovered=support(r.c)===support(system.c.slice(0,5))&&!system.c[5];
  r.coefficientError=Math.hypot(...r.c.map((v,i)=>v-system.c[i]));
 }
 return {policy,steps,records};
}
