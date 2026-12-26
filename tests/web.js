(async()=>{
 const checks=[],report={checks,width:innerWidth,ua:navigator.userAgent};
 function ok(x,k){if(!x)throw Error(k);checks.push(k)}
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 async function ready(){for(let i=0;i<250&&busy;i++)await wait(25);if(busy||!state)throw Error($('why').textContent+' worker timeout')}
 async function hit(key){$(key).click();await ready()}
 const shot=async k=>{await wait(300);document.title='shot-'+k;await wait(460)};
 try{
  await ready();ok(state.type==='warm'&&state.y.length===81,'warm observation');
  ok(document.documentElement.lang==='en'&&document.documentElement.scrollWidth<=innerWidth,'English and fits');
  await shot('release');
  await hit('next');ok(state.type==='locked'&&!state.y,'sealed');
  const id=state.id;
  $('candidate').value=1;$('candidate').dispatchEvent(new Event('change'));await ready();
  ok(state.id===id&&$('candidate').value==='1','alternative');
  const locked=state.pred.slice();await shot('locked');await hit('next');
  ok(state.type==='observed'&&JSON.stringify(locked)===JSON.stringify(state.pred)&&state.count===1,'unchanged prediction');
  ok(mse(state.y,state.pred)>0,'residual');
  $('position').value=3;await hit('use');ok(state.id===3&&!state.y,'manual lock');
  await hit('next');ok(state.count===2,'manual release');
  $('scrub').value=21;$('scrub').dispatchEvent(new Event('input'));ok(!play&&frame===21,'scrub');
  window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));await wait(250);ok(play&&frame>21,'play');
  await hit('play');ok(!play,'pause');
  for(const k of ['coverage','grid','decline']){
   await hit(k);
   const a=db.cases[k].runs.coverage;
   ok(state.count===5&&state.seed===db.cases[k].cfg.seed&&state.r===a.records[5].abstain&&Math.abs(Math.sqrt(mse(state.pred,state.y))-a.steps[4].preRMSE)<1e-10&&JSON.stringify(state.estimate)===JSON.stringify(a.records[5].c),k+' offline agreement');
  }
  const out=await (await fetch($('save').href)).json();ok(out.comparison.cfg.seed===state.seed,'download');
  $('lang').click();ok($('answer').textContent.includes('拒答'),'decline translation');await shot('decline');
  ok(document.documentElement.scrollWidth<=innerWidth,'Chinese fits');
  await hit('reset');ok(state.type==='warm','reset');
  ok([...document.querySelectorAll('button,input,a,select,canvas')].every(e=>e.textContent.trim()||e.getAttribute('aria-label')||e.labels?.length),'accessible names');
 }catch(e){report.error=e.message+' '+e.stack}
 await fetch('./result',{method:'POST',body:JSON.stringify(report)});
})()
