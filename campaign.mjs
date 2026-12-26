import {instance,levels,families} from './src/plant.mjs';
import {policies,library,support} from './src/infer.mjs';
import {episode} from './src/run.mjs';
import {warm,trajectory,mse} from './src/math.mjs';
import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const file=fileURLToPath(import.meta.url),dir='experiments/independent';
mkdirSync(dir,{recursive:true});
const freeze=readFileSync('deps/freeze.sha256','utf8');
const sha=b=>createHash('sha256').update(b).digest('hex');
for(const line of freeze.trim().split('\n')){
 const [h,p]=line.split('  ');assert.equal(sha(readFileSync(p)),h,'changed protocol '+p);
}
const fingerprint=sha(freeze),params=JSON.parse(readFileSync('deps/seeds.json'));
function identifiable(system,r,distances){
 if(system.sigma||system.c[5])return false;
 const sum=library.map(()=>0),truth=support(system.c.slice(0,5));
 for(const a of [warm,...r.steps.map(s=>s.act)]){
  if(!distances.has(String(a))){
   const y=trajectory(system.c,a,4);
   distances.set(String(a),library.map(c=>mse(trajectory(c,a),y)));
  }
  distances.get(String(a)).forEach((x,i)=>sum[i]+=x/6);
 }
 let right=Infinity,wrong=Infinity;
 for(let i=0;i<sum.length;i++){
  const rms=Math.sqrt(sum[i]);
  if(support(library[i])===truth)right=Math.min(right,rms);else wrong=Math.min(wrong,rms);
 }
 return wrong>.01&&wrong-right>.005;
}
const part=i=>dir+'/'+i+'.json';
function save(p,x){
 writeFileSync(p+'.tmp',JSON.stringify(x));renameSync(p+'.tmp',p);
}
if(process.argv[2]==='--part'){
 const i=+process.argv[3],rows=[];
 assert(i>=0&&i<20&&Number.isInteger(i));
 episode(instance(7101,'linear',0),'coverage',29001);
 for(const cfg of params.slice(i*15,i*15+15)){
  const {seed,family,noise,policySeed}=cfg;
  const system=instance(seed,family,noise),distances=new Map(),runs=[];
  for(let j=0;j<policies.length;j++){
   const p=policies[(j+seed)%policies.length],start=process.cpuUsage();
   const r=episode(system,p,policySeed);
   const {user,system:sys}=process.cpuUsage(start);
   r.cpuUs=user+sys;r.identifiable=identifiable(system,r,distances);runs.push(r);
  }
  rows.push({system,runs});
 }
 save(part(i),{fingerprint,rows});
}else{
 const stats={fingerprint,errors:[],timeouts:[],completed:[],resumed:[]};
 const start=performance.now();
 for(let i=0;i<20;i++){
  if(process.argv.includes('--resume')&&existsSync(part(i))){
   const x=JSON.parse(readFileSync(part(i)));
   if(x.fingerprint===fingerprint&&x.rows.length===15){stats.resumed.push(i);continue}
  }
  const r=spawnSync(process.execPath,[file,'--part',String(i)],{timeout:60000,encoding:'utf8'});
  if(r.status!==0){
   (r.error?.code==='ETIMEDOUT'?stats.timeouts:stats.errors).push({shard:i,error:r.stderr||r.error?.message||String(r.status)});
  }else stats.completed.push(i);
  stats.elapsed=performance.now()-start;save('experiments/status.json',stats);
 }
 stats.elapsed=performance.now()-start;save('experiments/status.json',stats);
 console.log(stats);assert.equal(stats.completed.length+stats.resumed.length,20);
}
