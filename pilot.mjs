import {writeFileSync} from 'node:fs';
import {instance,levels,families} from './src/plant.mjs';
import {policies} from './src/infer.mjs';
import {episode} from './src/run.mjs';
let rows=[],n=0;const start=performance.now();
for(const f of families)for(const noise of levels){
 const system=instance(7101+n,f,noise);
 for(const p of policies)rows.push({system,...episode(system,p,29001+n,n===0)});
 n++;
}
const summary={split:'development only',systems:n,runs:rows.length,ms:performance.now()-start,policies:{}};
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length;
for(const p of policies){
 const group=rows.filter(r=>r.policy===p);
 const e=b=>mean(group.map(r=>r.records[b].error));
 summary.policies[p]={nrmse:[0,1,3,5].map(e),declined:group.filter(r=>r.records[5].abstain).length,repeat:mean(group.flatMap(r=>r.steps.slice(1).map(s=>+(s.gap===0))))};
}
writeFileSync('experiments/pilot.json',JSON.stringify(rows));writeFileSync('experiments/development.json',JSON.stringify(summary,null,2));
console.log(summary.systems,summary.runs,summary.ms);console.table(Object.entries(summary.policies).map(([p,r])=>({p,...r.nrmse,declined:r.declined,repeat:r.repeat})));
