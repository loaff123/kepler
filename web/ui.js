const $=id=>document.getElementById(id),text=(id,s)=>$(id).textContent=s,db=JSON.parse($('bundle').textContent);
let zh=false,state=null,busy=false,worker,play=false,frame=0,which=null,download;
const tr=(a,b)=>zh?b:a;
const workerUrl=URL.createObjectURL(new Blob([$('engine').textContent],{type:'text/javascript'}));
function send(type,opts={}){
 play=false;busy=true;$('next').disabled=true;$('candidate').disabled=true;
 worker.postMessage({type,...opts});
}
function reset(tag=null){
 if(worker)worker.terminate();which=tag;state=null;frame=0;
 worker=new Worker(workerUrl);
 worker.onerror=e=>{text('why',e.message);busy=false};
 worker.onmessage=({data})=>{
  if(data.error){text('why',data.error);return}
  state=data;busy=false;frame=0;
  if(data.id!==undefined)$('position').value=data.id;
  play=data.type!=='warm';render();
 };
 $('position').value=13;
 send(which?'case':'new',{cfg:which?db.cases[which].cfg:db.default});
}
const equation=c=>'x″ = '+c.map((x,i)=>x?'-'+x.toFixed(2)+['x','v','x³','v|v|','sin(x)'][i]:'').filter(Boolean).join(' ');
function manual(){
 const [x,v]=controls[+$('position').value];text('initial','x '+x.toFixed(1)+'   v '+v.toFixed(1));
}
function render(){
 if(!state)return;
 document.documentElement.lang=zh?'zh-CN':'en';
 const s=state,warmup=s.type==='warm',lock=s.type==='locked',done=s.count===5;
 const labels={strap:['EXPERIMENT DESIGN   /   02','实验设计   /   02'],reset:['Reset','重置'],lang:['简中','English'],key1:['━ Prediction','━ 预测'],key2:['┄ Alternative','┄ 另一模型'],key3:[lock?'○ Sealed':'• Observation',lock?'○ 未揭示':'• 观测'],flag:['LIVE SIMULATION  /  '+s.seed,'实时模拟  /  '+s.seed],control:['Release preset','释放初值'],use:['Lock preset','锁定初值'],auto:['Auto design','自动选取'],cases:['Five-release replays','五次释放回放'],coverage:['Coverage wins','覆盖胜出'],grid:['Grid wins','网格胜出'],decline:['Insufficient evidence','证据不足'],save:['Save run','保存实验']};
 labels.fit=lock?['Choose a forecast','选择预测方程']:['Models used','使用的模型'];
 for(const id in labels)text(id,tr(...labels[id]));
 text('stage',warmup?tr('SHARED WARMUP','共同预实验'):lock?tr('PREDICTION LOCKED','预测已锁定'):tr('OBSERVATION REVEALED','已揭示观测'));
 text('count',s.count+' / 5   ·   x₀ '+s.a[0]+'   v₀ '+s.a[1]);
 text('headline',warmup?tr('Which spring is it?','哪条方程描述了弹簧？'):lock?tr('A forecast before the data','先看预测，再看数据'):tr('How far off was it?','预测偏了多少？'));
 text('why',warmup?tr('Both fits follow this small release. Drag the mass or let the algorithm choose a more revealing test.','两个模型都能拟合这次小幅释放。拖动质量块或让算法选择下一次实验。'):lock?tr('The teal curve is locked. Reveal the sample to compare the residual below.','青绿色预测已锁定。揭示样本后在下方查看残差。'):tr('Locked forecast RMSE  ','锁定预测的均方根误差  ')+Math.sqrt(mse(s.pred,s.y)).toFixed(4));
 text('next',done?tr('New experiment','重新实验'):lock?tr('Reveal observation','揭示观测'):tr('Design next release','设计下一次释放 →'));
 for(const id of ['use','auto','position'])$(id).disabled=done;
 $('next').disabled=busy;$('candidate').disabled=!lock||busy;
 $('candidate').textContent='';s.options.forEach((c,i)=>$('candidate').add(new Option(equation(c),i)));
 $('candidate').value=s.options.findIndex(c=>equation(c)===equation(s.c));
 text('equation',equation(s.c));text('rival',equation(s.alt));
 text('answer',s.r==='residual'?tr('Declined · poor fit to observed data.','拒答 · 对已有观测的拟合误差过大。'):s.r?tr('Declined · competing terms still plausible.','拒答 · 多组方程项仍能解释观测。'):tr('Provisional fit · one support dominates.','暂定拟合 · 一组方程项占优。'));
 text('proof',tr('Position only · 81 samples · dimensionless units. The shaded interval has the largest 0.5-unit mean squared gap.','仅观测位置 · 81 点 · 无量纲。阴影为平均平方分歧最大的 0.5 时间段。'));
 text('numbers',tr('Independent simulation · 300 systems, mean test error after 5 releases. Lower is better. Coverage ','独立模拟 · 300 个系统，5 次释放后的平均测试误差，越低越好。覆盖 ')+db.summary.coverage.toFixed(4)+tr(' · grid ',' · 网格 ')+db.summary.grid.toFixed(4)+tr(' · random ',' · 随机 ')+db.summary.random.toFixed(4)+tr(' · pure disagreement ',' · 纯分歧 ')+db.summary.disagreement.toFixed(4));
 text('note',tr('Kepler v2 · Synthetic displacement, 924 candidate equations. Replays rerun coverage locally. Comparisons use frozen offline scores.','Kepler v2 · 模拟位移，924 条候选方程。回放在本机重算覆盖策略，对比取自离线冻结结果。'));
 const cfg=which?db.cases[which].cfg:db.default;
 let summary='σ '+cfg.noise+' · '+tr('Seed ','种子 ')+s.seed;
 if(which&&done){
  const r=db.cases[which].runs;
  summary+=tr(' · coverage ',' · 覆盖 ')+r.coverage.records[5].error.toFixed(4)+tr(' · grid ',' · 网格 ')+r.grid.records[5].error.toFixed(4);
 }
 text('compare',summary);
 $('scope').setAttribute('aria-label',tr('Position, model disagreement and residual over time','位置、模型分歧及残差随时间的变化'));
 $('spring').setAttribute('aria-label',tr('Drag mass or use release preset','拖动质量块或使用释放初值滑块'));
 $('scrub').setAttribute('aria-label',tr('Time','时间'));
 if(download)URL.revokeObjectURL(download);
 const output={version:2,seed:s.seed,state:s};
 if(which&&done)output.comparison=db.cases[which];
 $('save').href=download=URL.createObjectURL(new Blob([JSON.stringify(output)],{type:'application/json'}));
 manual();draw();
}
function draw(){
 if(!state)return;
 const {pred,other,y}=state,t=Math.round(frame),series=y||pred;
 const ctx=$('scope').getContext('2d');ctx.setTransform(1.5,0,0,1.5,0,0);ctx.clearRect(0,0,720,390);
 const X=i=>48+i*8.15;
 const lim=Math.max(.15,...pred.map(Math.abs),...other.map(Math.abs),...series.map(Math.abs));
 const Y=v=>137-v/lim*107;
 const res=series.map((v,i)=>v-pred[i]),maxr=Math.max(.005,...res.map(Math.abs)),R=v=>316-31*v/maxr;
 let at=0,best=-1;
 for(let i=0;i<=70;i++){
  let q=mse(pred.slice(i,i+11),other.slice(i,i+11));if(q>best){best=q;at=i}
 }
 ctx.fillStyle='#254451';ctx.fillRect(X(at),20,81.5,233);
 function line(x,y,a,b,col){ctx.strokeStyle=col;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()}
 ctx.fillStyle='#cfdee0';ctx.font='17px monospace';
 for(let j=0;j<5;j++){const x=X(j*20);line(x,20,x,350,'#37545f');ctx.fillText(String(j),x-5,377)}
 for(const v of [0,lim,-lim]){line(46,Y(v),700,Y(v),'#547180');ctx.fillText(v.toFixed(1),0,Y(v)+4)}
 line(46,R(0),700,R(0),'#547180');
 ctx.fillText(y?tr('Residual ±','残差 ±')+maxr.toFixed(3):tr('Residual sealed','残差未揭示'),48,278);
 function curve(arr,transform,col,dashed){
  ctx.strokeStyle=col;ctx.lineWidth=3;ctx.setLineDash(dashed?[8,6]:[]);ctx.beginPath();
  arr.forEach((v,i)=>ctx.lineTo(X(i),transform(v)));ctx.stroke();ctx.setLineDash([]);
 }
 curve(pred,Y,'#7be9c6');curve(other,Y,'#ffc17e',true);
 if(y){
  ctx.fillStyle='#ffffff';y.forEach((v,i)=>ctx.fillRect(X(i)-2,Y(v)-2,4,4));curve(res,R,'#bdd2ff');
 }
 line(X(t),20,X(t),350,'#fff');
 const c=$('spring').getContext('2d');c.clearRect(0,0,1100,140);
 const x=550+series[t]*205;
 c.strokeStyle='#a2bac0';c.lineWidth=4;c.beginPath();c.moveTo(24,20);c.lineTo(24,120);c.moveTo(24,70);
 for(let i=0;i<=38;i++)c.lineTo(24+(x-54)*i/38,i===0||i===38?70:i%2?47:93);
 c.stroke();c.fillStyle='#7be9c6';c.fillRect(x-30,40,60,60);c.fillStyle='#153444';c.fillRect(x-7,63,14,14);
 text('peak',tr('Peak gap ','分歧峰段 ')+(at*dt).toFixed(2)+'–'+((at+10)*dt).toFixed(2));
 text('play',play?tr('Pause','暂停'):tr('Play','播放'));text('time','t '+(t*dt).toFixed(2)+' / 4');$('scrub').value=t;
}
function plan(id,choice=0){if(!busy&&state&&state.count<5)send('plan',{id,choice})}
$('next').onclick=()=>state.count===5?reset():state.type==='locked'?send('reveal'):plan(null);
$('candidate').onchange=()=>plan(state.id,+$('candidate').value);
$('position').oninput=manual;$('use').onclick=()=>plan(+$('position').value);$('auto').onclick=()=>plan(null);
$('reset').onclick=()=>reset();$('lang').onclick=()=>{zh=!zh;render()};
for(const key of ['coverage','grid','decline'])$(key).onclick=()=>reset(key);
$('scrub').oninput=()=>{play=false;frame=+$('scrub').value;draw()};
$('play').onclick=()=>{if(frame>=80)frame=0;play=!play;draw()};
$('spring').onpointerdown=e=>{if(!state||state.count===5)return;play=false;$('spring').setPointerCapture(e.pointerId)};
$('spring').onpointermove=e=>{
 if(!$('spring').hasPointerCapture(e.pointerId))return;
 const b=$('spring').getBoundingClientRect(),x=((e.clientX-b.left)/b.width*1100-550)/205;
 const dist=controls.map(([p,v])=>Math.abs(p-x)+Math.abs(v)*.1);
 $('position').value=dist.indexOf(Math.min(...dist));manual();
 const c=$('spring').getContext('2d');draw();c.strokeStyle='#ffc17e';c.strokeRect(520+205*controls[+$('position').value][0],39,61,61);
};
$('spring').onpointerup=e=>{if($('spring').hasPointerCapture(e.pointerId))plan(+$('position').value)};
window.addEventListener('keydown',e=>{
 if(['BUTTON','INPUT','SELECT','A'].includes(e.target.tagName))return;
 if(e.code==='Space'){e.preventDefault();$('play').click()}
 if(e.key==='Enter')$('next').click();
 if(e.key==='r')reset();
});
let past=0;
function animate(now){
 if(play&&state){frame=Math.min(80,frame+Math.min(100,now-past)/50);if(frame>=80)play=false;draw()}
 past=now;requestAnimationFrame(animate);
}
reset();requestAnimationFrame(animate);
