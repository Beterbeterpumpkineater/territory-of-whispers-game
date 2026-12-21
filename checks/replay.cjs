'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../match'),W=require('../world'),P=require('../play'),B=require('../rivals');
const first=()=>({version:1,seed:25,steps:[['claim',0],['claim',0]]});
test('reload respects the single conversation and omits unconfirmed terms',()=>{
 const record=first(),s=P.resume(record);
 M.talk(s,1);
 const reply=B.meeting(M.view(s,1));
 record.steps.push(['skip']);
 const loaded=P.resume(record);
 assert.ok(reply);assert.equal(loaded.phase,'move');assert.equal(loaded.exchange,null);
 assert.throws(()=>M.talk(loaded,2));assert.equal(JSON.stringify(record).includes(reply),false);
 M.close(s);assert.deepEqual(s,loaded);
});
test('a binding trade survives reload exactly once and a stale quote fails',()=>{
 const record={version:1,seed:193,steps:[]},s=M.start(record.seed);
 const go=row=>{P.apply(s,row);record.steps.push(row)};
 while(s.draft){const c=M.open(s);go(['claim',c[183%c.length]])}
 while(record.steps.length<57&&s.phase!=='over'){
   if(M.active(s)===0){const a=B.choose(M.view(s,0));go(['skip']);go(['play',a.to,a.code])}
   else go(['rival']);
 }
 assert.equal(M.active(s),0);M.talk(s,1);assert.equal(s.exchange.offer,'buy');
 assert.throws(()=>P.resume({...record,steps:[...record.steps,['trade',1,'sell']]}));
 const tools=s.w.tools[0],mill=s.w.grain[s.home[0]];
 go(['trade',1,'buy']);
 const restored=P.resume(record);
 assert.deepEqual(restored,s);
 assert.equal(restored.w.tools[0],tools-1);assert.equal(restored.w.grain[s.home[0]],mill+1);
 assert.throws(()=>P.apply(restored,['trade',1,'buy']));
});
test('replay preserves a whole legal game including rotation, warnings and the sole winner',()=>{
 let wins=0,warnings=0;
 for(let n=0;n<36;n++){
  const s=M.start(n+10),record={version:1,seed:s.seed,steps:[]};
  const go=row=>{P.apply(s,row);record.steps.push(row)};
  while(s.draft){const c=M.open(s);go(['claim',c[n%c.length]])}
  const original=structuredClone(s);
  while(s.phase!=='over'&&s.clock.round<36){
   const v=M.view(s,0);
   if(v.warning)warnings++;
   if(v.active===0){
    const a=B.choose(v);go(['skip']);go(['play',a.to,a.code]);
   }else go(['rival']);
   B.step(original);
  }
  assert.equal(s.phase,'over');assert.deepEqual(s,original);
  assert.deepEqual(P.resume(JSON.parse(JSON.stringify(record))),s);
  assert.equal(s.log.length%6,0);assert.equal(s.clock.claims.length,1);
  assert.throws(()=>P.apply(s,['rival']));wins++;
 }
 assert.equal(wins,36);assert.ok(warnings>0);
});
test('invalid versions, unknown moves, illegal actors and out of range moves reject',()=>{
 for(const bad of [{version:2},{seed:2.3},{seed:4294967296},{steps:[] + 'invalid'}])assert.throws(()=>P.resume({...first(),...bad}));
 for(const extra of [[['rival']],[['skip'],['skip']],[['play','2,1','flow3']],[['skip'],['play',W.gates[4],'wait']],[['skip'],['play','2,1','flow4']],[['skip'],['play','2,1','farm']],[['skip'],['play','fake','wait']],[['bogus']]]){
  const r=first();r.steps.push(...extra);assert.throws(()=>P.resume(r));
 }
});
