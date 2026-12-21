'use strict';
// Supply browser checks with ordinary legal input histories, never privileged state.
const W=require('../world'),M=require('../match'),B=require('../rivals'),P=require('../play');
const fs=require('node:fs'),path=require('node:path');
function examples(){
 const samples={};
 for(let n=0;n<500;n++){
  const s=M.start(n+10),r={version:1,seed:s.seed,steps:[]};
  const go=row=>{const result=P.apply(s,row);r.steps.push(row);return result};
  const keep=(label,more={})=>{
   if(!samples[label])samples[label]={record:structuredClone(r),...more};
  };
  while(s.draft){
   const c=M.open(s);go(['claim',c[n%c.length]]);
   if(s.draft&&s.draftRound>1)keep('retry',{round:s.draftRound});
  }
  while(s.phase!=='over'&&s.clock.round<36){
   const v=M.view(s,0);
   if(v.streak)keep(v.warning?'contender':'bystander',{warning:v.warning,bonus:M.boost(s)});
   if(v.active===0){
    for(const id of W.ids.slice(1)){
     const child=structuredClone(s);M.talk(child,id);
     const trade=child.exchange.offer;
     if(trade)keep('deal',{id,trade});
    }
    const a=B.choose(v);go(['skip']);go(['play',a.to,a.code]);
   }else go(['rival']);
  }
  if(s.phase==='over'){
   const winner=M.view(s,0).winner;
   keep(winner===0?'victory':'loss',{name:W.names[winner],goal:s.clock.winner});
   if(s.clock.round>6)keep('long',{round:s.clock.round});
  }
  if(['retry','victory','loss','contender','bystander','deal','long'].every(k=>samples[k]))return samples;
 }
 throw Error('Insufficient examples');
}
if(require.main===module){
 const results=examples();
 fs.writeFileSync(path.join(__dirname,'results','cases.json'),JSON.stringify(results));
 for(const [label,{record,...rest}] of Object.entries(results))console.log(label,record.seed,record.steps.length,rest);
}
module.exports=examples;
