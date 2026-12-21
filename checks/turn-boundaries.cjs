'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const R=require('../rounds.js'), W=require('../world.js'), M=require('../match.js');

function game(goals=[1,5,3,0,2,4]){
  const s=M.start(0);
  M.resolve(s,W.ids);
  M.resolve(s,goals);
  return s;
}
function turn(s,to=s.pos[M.active(s)],code='wait'){
  M.talk(s,-1);
  M.move(s,to);
  return M.play(s,code);
}

test('sixth gate move irrigates a marsh at dusk and wins for its hidden objective owner',()=>{
  const s=game();
  turn(s,W.plots[6],'woods');
  turn(s);turn(s);turn(s);
  turn(s,W.plots[8],'wet');
  assert.equal(s.w.land[8],'marsh');
  assert.equal(R.measure(s.w).some(g=>g.done),false);
  const pass=structuredClone(s);
  assert.deepEqual(turn(pass).claims,[]);
  assert.equal(M.active(s),5);
  assert.equal(turn(s,W.gates[5],'flow4').winner,'Sanctuary');
  assert.equal(s.w.land[8],'wet');
  for(const id of W.ids)assert.equal(M.view(s,id).winner,2);
});

function collision(goals){
  const s=game(goals);
  turn(s,W.markets[0],'link1');turn(s);turn(s,W.gates[2],'flow0');
  turn(s,W.markets[3],'link1');turn(s,W.plots[8],'woods');turn(s);
  turn(s,W.gates[1],'flow0');turn(s);turn(s);
  turn(s,W.plots[3],'woods');turn(s,W.markets[5],'link1');
  const result=turn(s);
  assert.deepEqual(result.claims,['Great Lake','Sanctuary','Monopoly']);
  assert.equal(result.winner,null);
  return s;
}

test('three contenders see only the other qualifying goals, with ownership kept private',()=>{
  const s=collision(), swapped=collision([1,5,3,4,2,0]);
  assert.deepEqual(W.ids.map(i=>M.view(s,i).warning),[
    null,null,['Great Lake','Monopoly'],['Sanctuary','Monopoly'],null,['Great Lake','Sanctuary']
  ]);
  // Exchanging two rivals’ goals must leave every other view unchanged.
  for(const i of [0,1,2,4])assert.deepEqual(M.view(s,i),M.view(swapped,i));
});

test('all six respond after a tie and the last can still cancel the sole remaining claim',()=>{
  const s=collision();
  assert.deepEqual(M.view(s,0).order,[2,3,4,5,0,1]);
  assert.equal(turn(s,W.gates[2],'flow3'),null);
  assert.equal(turn(s,W.markets[3],'cut1'),null);
  for(let i=0;i<3;i++)assert.equal(turn(s),null);
  assert.equal(M.active(s),1);
  assert.equal(turn(structuredClone(s)).winner,'Sanctuary');
  assert.deepEqual(turn(s,W.plots[1],'fallow').claims,[]);
  assert.equal(M.view(s,0).round,4);
  for(const i of W.ids)assert.equal(M.view(s,i).warning,null);
});

test('first goes to the back, with five short gaps and one long gap per seat across wraparound',()=>{
  const order=[3,1,5,0,4,2], clock=R.start(order), times=W.ids.map(()=>[]);
  for(let move=0;move<42;move++){
    const seat=R.active(clock), round=Math.floor(move/6);
    assert.equal(seat,order[(round+move)%6]);
    times[seat].push(move);
    R.end(clock,seat,()=>[]);
  }
  for(const turns of times){
    const gaps=turns.slice(1).map((at,i)=>at-turns[i]-1);
    assert.deepEqual(gaps.sort((a,b)=>a-b),[4,4,4,4,4,10]);
  }
});
