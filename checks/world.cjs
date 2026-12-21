'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const W=require('../world.js'), R=require('../rounds.js');
const ids=[0,1,2,3,4,5];
test('one shared center, six contiguous 28-tile territories, all 169 hexes walkable',()=>{
  assert.equal(W.tiles.length,169);
  for(const i of [-1,...ids]){
    const zone=W.tiles.filter(t=>t.zone===i);
    assert.equal(zone.length,i===-1?1:28);
    const seen=new Set([zone[0].key]);
    for(const k of seen)for(const adj of W.tile(k).adj)if(W.tile(adj).zone===i)seen.add(adj);
    assert.equal(seen.size,zone.length);
  }
  for(const t of W.tiles){
    const ds=new Map([[t.key,0]]);
    for(const [k,d] of ds)for(const v of W.tile(k).adj)if(!ds.has(v))ds.set(v,d+1);
    assert.equal(ds.size,169);
    for(const [k,d] of ds){
      const path=W.route(t.key,k);
      assert.equal(d,W.distance(t.key,k));assert.equal(path.length,d+1);
      assert.equal(path[0],t.key);assert.equal(path.at(-1),k);
      for(let j=1;j<path.length;j++)assert.ok(W.tile(path[j-1]).adj.includes(path[j]));
    }
  }
});
test('distinct sites, accessible opening and no winners at setup',()=>{
  const all=[...W.gates,...W.basins,...W.markets,...W.plots,...W.homes];
  assert.equal(new Set(all).size,33);
  ids.forEach(i=>{
    for(const k of [W.gates[i],W.plots[i],W.markets[i],W.basins[i]]){
      assert.equal(W.tile(k).zone,i);assert.ok(W.distance(W.homes[i],k)<=3);
    }
  });
  for(let n=1;n<=100;n++){
    const w=W.generate(n);
    assert.deepEqual(w,W.generate(n));assert.equal(R.measure(w).some(g=>g.done),false);
    assert.equal(w.land.length,9);assert.equal(new Set(w.water).size,3);
    assert.ok([3,4].includes(w.land.filter(v=>v==='farm').length));
    assert.ok([3,4].includes(w.land.filter(v=>['wet','woods'].includes(v)).length));
    assert.deepEqual(W.settle(w),[]);
  }
});
