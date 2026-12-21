'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const R=require('../rounds.js');
const seats=[0,1,2,3,4,5], claim=['Great Lake','Shared Water','Harvest','Sanctuary','Monopoly','Free Passage'];
const board=()=>({water:[0,0,1,1,2,2],land:['farm','farm','farm','farm','farm','dry','dry','woods','woods'],links:[[0,1],[1,2],[2,3],[3,4]]});
function fixture(){
  const clock=R.start(seats), world=board();
  const go=(change=()=>{})=>{change(world);return R.end(clock,R.active(clock),()=>R.measure(world).filter(g=>g.done).map(g=>g.name))};
  return {clock,world,go,round:()=>seats.map(()=>go()).at(-1)};
}
test('a field irrigated on move two can be drained on move six',()=>{
 const {go,clock}=fixture();
 go(); go(w=>w.land[5]='farm');go();go();go();assert.equal(clock.winner,null);
 assert.equal(go(w=>w.land[5]='dry').winner,null);assert.equal(clock.round,2);
});
test('only the sixth move triggers settlement, whoever completed the objective',()=>{
 const {go,clock}=fixture(); for(let i=0;i<5;i++)assert.equal(go(w=>w.land[5]='farm'),null);
 assert.equal(go().winner,'Harvest');assert.equal(clock.winner,'Harvest');assert.throws(()=>go());
});
test('two or three goals give every player another response, with no seat-order tie break',()=>{
 const {world,go,round,clock}=fixture();world.water=[0,0,0,0,1,1];world.land[5]='farm';world.links=[[0,1],[0,2],[0,3],[0,4],[0,5]];
 assert.deepEqual(round().claims,['Great Lake','Harvest','Monopoly']);
 go(w=>{w.links=[]; w.land[5]='dry'}); for(let i=0;i<4;i++)go();assert.equal(clock.winner,null);
 assert.equal(go().winner,'Great Lake');
});
test('no automatic win for the last remaining claimant until all six moves resolve',()=>{
 const {world,go,round,clock}=fixture(); world.water=[0,0,0,0,1,1];world.land[5]='farm'; round();
 go(w=>w.land[5]='dry');for(let i=0;i<4;i++)go();assert.equal(go(w=>w.water[2]=3).winner,null);
 assert.equal(clock.streak,0);assert.equal(clock.round,3);
});
test('each seat gets every position once per cycle, including sudden death',()=>{
 const {clock,world,go}=fixture();world.water=[0,0,0,0,1,1];world.land[5]='farm';
 let last=-1;const ord=seats.map(()=>[]);
 for(let r=0;r<6;r++)for(const i of seats){const a=R.active(clock);assert.notEqual(a,last);last=a;ord[a].push(i);go()}
 for(const o of ord)assert.deepEqual(o.sort(),seats);
 assert.equal(clock.streak,6);assert.equal(clock.winner,null);
});
test('invalid order or wrong player cannot advance the round',()=>{
 assert.throws(()=>R.start([0,1,1,3,4,5]));const t=R.start(seats);assert.throws(()=>R.end(t,1,()=>[]));assert.equal(R.active(t),0);
});
test('trade objectives need all six markets connected, then check every market closure',()=>{
 const w=board(), ends=()=>R.measure(w).filter(c=>c.done).map(c=>c.name);
 assert.deepEqual(ends(),[]);w.links.push([4,5]);assert.deepEqual(ends(),[]);
 w.links.push([5,0]); assert.deepEqual(ends(),['Free Passage']);
 w.links=[[0,1],[0,2],[0,3],[0,4],[0,5]];assert.deepEqual(ends(),['Monopoly']);
 w.links.pop();assert.deepEqual(ends(),[]);
});
test('matches the original six goals and their thresholds',()=>{
 const w=board(), check=()=>R.measure(w);assert.deepEqual(check().map(g=>g.name),claim);
 w.water=[0,1,2,3,4,4];w.land=['woods','woods','wet','wet','wet','wet','dry','dry','dry'];
 assert.deepEqual(check().map(g=>g.done),[false,true,false,true,false,false]);
});
