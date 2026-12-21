'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const W=require('../world'),M=require('../match'),R=require('../rounds'),Ex=require('../examples');

test('Each home and goal gets a legal opening example without changing the board',()=>{
  for(let seed=0;seed<32;seed++){
    const {w}=M.start(seed),original=structuredClone(w),before=R.measure(w);
    for(const z of W.ids){
      const home=W.ids.slice();
      [home[0],home[z]]=[z,0];
      for(const i of W.ids){
        const hint=Ex.suggest(w,home,W.homes[z],i);
        const tag='map '+seed+', '+W.regions[z]+', '+R.goals[i];
        assert.ok(hint,tag);
        const {site,code,distance}=hint;
        assert.equal(W.distance(W.homes[z],site),distance,tag);
        assert.ok(M.options(w,home,0,site).includes(code),tag);
        const next=structuredClone(w);
        M.effect(next,0,site,code);
        W.settle(next);
        if(i>=3)assert.deepEqual(next.water,original.water,tag);
        if(i>=4)assert.equal(R.groups(next.links),3,tag);
        else if(i===2&&code.startsWith('flow'))assert.ok(W.flow(w)[Number(code.at(-1))]===0,tag);
        else assert.equal(R.measure(next)[i].count,before[i].count+1,tag);
      }
    }
    assert.deepEqual(w,original);
  }
});

test('A qualifying goal does not suggest another move',()=>{
  const {w}=M.start(25);
  w.land.fill('woods');
  assert.equal(Ex.suggest(w,W.ids,W.homes[0],3),null);
});
