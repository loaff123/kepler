import {trajectory,random,controls,warm} from './math.mjs';
export const families=['linear','cubic','drag','pendulum','outside'];
export const levels=[0,.005,.04];
export function instance(seed,family,sigma){
 const r=random(Math.imul(seed,2654435761)),k=.84+.9*r(),d=.11+.28*r(),h=.2+.54*r();
 const c=[k,d,0,0,0,0];switch(family){
  case 'cubic':c[2]=h;break;
  case 'drag':c[3]=h;break;
  case 'pendulum':c[4]=k;c[0]=0;break;
  case 'outside':c[5]=h;break;
  case 'linear':break;
  default:throw Error('unknown family');
 }
 return {seed,c,family,sigma};
}
// The evaluator owns this closure. The learner receives only immutable (action,y).
export function sensor({seed,sigma,c}){
 const counts=new Map();
 return id=>{
  const action=id===-1?warm:controls[id];if(!Number.isInteger(id)||!action)throw Error('unknown release');
  const rep=counts.get(id)||0;counts.set(id,rep+1);
  const r=random(Math.imul(seed,0x9e3779b1)^Math.imul(id+2,0x85ebca6b)^Math.imul(rep+1,0xc2b2ae35));
  const y=trajectory(c,action,4).map(x=>x+sigma*Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r()));
  return Object.freeze({action,y:Object.freeze(y)});
 };
}
