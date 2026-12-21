'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const W=require('../world.js'), R=require('../rounds.js'), M=require('../match.js');
function game(seed=1234) {
 const s=M.start(seed);
 while(s.draft)M.claim(s,M.open(s)[0]);
 return s;
}
function act(s,to,code='wait'){
  if(s.phase==='talk')M.talk(s,-1);
  M.move(s,to);return M.play(s,code);
}
test('draft both categories, ties give a single seat, never more than five rounds',()=>{
  const counts=[0,0,0,0,0,0];
  for(let i=0;i<600;i++){
    const s=M.start(i+20);
    for(const field of ['home','goal']){
      for(let j=0;j<5;j++){
        assert.equal(s.draft,field);
        M.resolve(s,W.ids.map(id=>s[field][id]===-1?j:-1));
        if(field==='home'&&j===0)counts[s.home.indexOf(0)]++;
        assert.equal(new Set(s[field].filter(x=>x!==-1)).size,j===4?6:j+1);
      }
      assert.deepEqual([...s[field]].sort(),W.ids);
    }
    assert.equal(s.phase,'talk');
  }
  assert.ok(counts.every(n=>n>=65&&n<=135),counts.join());
});
test('anonymous drafts reveal no identities and never force another choice after a win',()=>{
  for(let i=0;i<200;i++){
    const s=M.start(i);
    let n=0;
    while(s.draft){
      const {counts,available}=M.choices(s);
      assert.equal(counts.reduce((a,b)=>a+b),available.length-1);
      assert.ok(!JSON.stringify(M.view(s,0)).includes('picks'));
      assert.equal(s[s.draft][0],-1);
      M.claim(s,available[0]);assert.ok(++n<=10);
    }
    for(const key of ['home','goal'])assert.deepEqual([...s[key]].sort(),W.ids);
    for(const id of W.ids){
      const seen=M.view(s,id);assert.equal(seen.objective,R.goals[s.goal[id]]);
      assert.ok(!('goal' in seen||'rng' in seen));
      assert.equal(seen.warning,null);
    }
  }
});
test('a closed conversation cannot be reopened or leak into the record',()=>{
  const s=game(), id=R.active(s.clock),other=(id+1)%6;
  M.talk(s,other);assert.throws(()=>M.talk(s,(other+1)%6));
  assert.equal(M.view(s,(other+2)%6).exchange,undefined);
  assert.throws(()=>M.move(s,s.pos[id]));
  M.close(s);assert.throws(()=>M.talk(s,id));act(s,s.pos[id]);
  assert.equal(s.exchange,null);assert.equal(s.log.length,1);
  assert.deepEqual(Object.keys(s.log[0]).sort(),['action','from','round','seat','to']);
});
test('consent only for an unchanged offer, one atomic transfer, no undo or promise record',()=>{
  const s=game(),id=R.active(s.clock),other=(id+1)%6,a=s.home[id],b=s.home[other];
  s.w.grain[a]=1;s.w.stock[other]=1;
  M.talk(s,other);assert.equal(s.exchange.offer,'buy');
  assert.equal(s.w.grain[a],1);assert.equal(s.w.tools[id],1);
  assert.throws(()=>M.confirm(s,other,'sell'));assert.throws(()=>M.confirm(s,(other+1)%6,'buy'));
  M.confirm(s,other,'buy');
  assert.equal(s.w.grain[a],2);assert.equal(s.w.tools[id],0);
  assert.equal(s.w.tools[other],2);assert.equal(s.w.stock[other],0);
  assert.equal(s.w.grain[b],2);
  assert.throws(()=>M.confirm(s,other,'buy'));
  assert.equal(M.reach(s,id),2);assert.equal(s.exchange,null);
});
test('no action outside range, no double moves, restored mills confer an extra step',()=>{
  const s=game(),id=R.active(s.clock),z=s.home[id];s.w.grain[z]=1;
  assert.equal(M.reach(s,id),1);
  M.talk(s,-1);assert.throws(()=>M.move(s,W.gates[z]));M.move(s,W.markets[z]);
  assert.throws(()=>M.move(s,W.homes[z]));assert.throws(()=>M.play(s,'farm'));
  M.play(s,'restock');assert.equal(M.reach(s,id),2);
});
test('only contenders get the private collision notice, and the sixth response can stop a win',()=>{
  const s=game();
  s.w.water=[0,0,0,0,1,1];s.w.land=['woods','woods','woods','woods','woods','woods','fallow','fallow','fallow'];
  const step=()=>act(s,s.pos[R.active(s.clock)]);
  for(let i=0;i<5;i++)assert.equal(step(),null);
  assert.deepEqual(step().claims,['Great Lake','Sanctuary']);
  for(const id of W.ids){
    const a=M.view(s,id);
    assert.equal(!!a.warning,[0,3].includes(s.goal[id]));
    assert.equal(a.winner,null);
  }
  s.w.water=[0,0,0,1,1,1];
  for(let i=0;i<5;i++)assert.equal(step(),null);
  s.w.land[2]='fallow';assert.deepEqual(step().claims,[]);
  assert.equal(s.clock.round,3);assert.equal(s.clock.streak,0);
  s.w.land[2]='woods';for(let i=0;i<6;i++)step();
  assert.equal(M.view(s,0).winner,s.goal.indexOf(3));assert.equal(s.phase,'over');
  assert.throws(()=>step());
});
