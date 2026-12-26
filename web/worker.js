let read,loss,old,seed,chosen,locked;
function models(a){
 const rank=loss.map((x,i)=>({x,i})).sort((l,r)=>l.x-r.x);
 const byType=[];
 for(const {i} of rank)if(!byType.some(c=>support(c)===support(library[i])))byType.push(library[i]);
 const pick=byType[chosen]||byType[0];
 const alt=byType[byType.indexOf(pick)===0?1:0];
 return {c:pick,alt,options:byType,pred:trajectory(pick,a),other:trajectory(alt,a)};
}
function plan(id,choice=0){
 chosen=choice;
 const fit0=fit(loss,1+old.length);
 if(id==null)id=acquire('coverage',fit0,old,()=>0);
 const a=controls[id];
 locked={id,a,...models(a)};
 return {type:'locked',...locked,count:old.length,r:fit0.abstain,seed};
}
function reveal(){
 if(!locked||old.length>=5)throw Error('no forecast');
 const m=locked;locked=null;
 const sample=read(m.id);old.push(m.id);
 loss=ingest(loss,sample);
 const final=fit(loss,1+old.length);
 return {type:'observed',...m,count:old.length,y:sample.y,r:final.abstain,seed,estimate:final.c};
}
function init(cfg){
 old=[];chosen=0;locked=null;seed=cfg.seed;
 read=sensor(instance(seed,cfg.family,cfg.noise));
 const obs=read(-1);loss=ingest(null,obs);
 return {type:'warm',a:warm,...models(warm),count:0,y:obs.y,r:fit(loss,1).abstain,seed};
}
onmessage=({data:d})=>{
 try{
  let res;
  if(d.type==='new')res=init(d.cfg);
  if(d.type==='plan')res=plan(d.id,d.choice);
  if(d.type==='reveal')res=reveal();
  if(d.type==='case'){
   init(d.cfg);
   for(let i=0;i<5;i++){plan(null);res=reveal()}
  }
  postMessage(res);
 }catch(e){postMessage({error:String(e)})}
};
