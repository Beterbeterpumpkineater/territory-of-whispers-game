'use strict';
const World=(()=>{
  const ids=[0,1,2,3,4,5], regions=['Reedbank','Lowmere','Westfold','Pinewatch','High Tarn','Eastreach'];
  const names=['Blue','Green','Violet','Coral','Yellow','Orange'];
  const key=(q,r)=>q+','+r, cells=new Map(),tile=k=>cells.get(k);
  function spin(q,r,times){
    while(times-->0)[q,r]=[-r,q+r];
    return key(q,r);
  }
  const directions=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
  const orbit=(q,r)=>ids.map(i=>spin(q,r,i));
  const gates=orbit(2,1),basins=orbit(5,1),markets=orbit(2,4),homes=orbit(2,3);
  const plots=[...orbit(1,2),...orbit(3,1).filter((_,i)=>i%2===0)];
  const categories={gate:gates,market:markets,plot:plots,basin:basins};
  const add=(k,z)=>{
    const [q,r]=k.split(',').map(Number);
    let kind='ground',id=-1;
    for(const [name,list] of Object.entries(categories))if(list.includes(k)){kind=name;id=list.indexOf(k)}
    cells.set(k,{key:k,q,r,zone:z,kind,id});
  };
  add('0,0',-1);
  for(const i of ids)for(let d=1;d<=7;d++)for(let n=0;n<d;n++)add(spin(d-n,n,i),i);
  const tiles=[...cells.values()].sort((a,b)=>a.r-b.r||a.q-b.q);
  for(const t of tiles)t.adj=directions.map(([i,j])=>key(t.q+i,t.r+j)).filter(k=>cells.has(k));
  const zone=k=>tile(k).zone;
  const distance=(a,b)=>{
    const A=tile(a),B=tile(b),q=A.q-B.q,r=A.r-B.r;
    return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));
  };
  // Unit-cost movement on an open hexagon. Every step decreases cube distance by one.
  function route(start,to){
    const path=[start];
    while(start!==to){
      const d=distance(start,to);
      start=tile(start).adj.find(n=>distance(n,to)<d);
      path.push(start);
    }
    return path;
  }
  function roll(s,n){
    if(!Number.isInteger(n)||n<1||n>4294967296)throw Error('Empty or invalid draw');
    const top=4294967296-4294967296%n;
    do{s.rng=(Math.imul(1664525,s.rng)+1013904223)>>>0}while(s.rng>=top);
    return Math.floor(s.rng/(top/n));
  }
  function shuffle(s,list){
    const a=list.slice();
    for(let i=a.length-1;i>0;i--){const j=roll(s,i+1);[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  const flow=w=>ids.map(z=>w.water.filter(n=>n===z).length);
  function generate(seed){
    const s={rng:Math.imul(seed,0x85ebca6b)>>>0}, r=roll(s,6);
    const recipients=shuffle(s,ids).slice(0,3);
    const water=ids.map(i=>recipients[Math.floor(((i+r)%6)/2)]);
    // Each supplied territory starts with at least one irrigated field.
    const land=plots.map(()=>'fallow');
    for(const z of recipients){
      const candidates=plots.map((k,i)=>zone(k)===z?i:-1).filter(i=>i>=0);
      land[candidates[roll(s,candidates.length)]]='farm';
    }
    const spare=shuffle(s,plots.map((_,i)=>i).filter(i=>land[i]==='fallow'));
    const extra=spare.find(i=>recipients.includes(zone(plots[i])));
    if(extra!==undefined&&roll(s,4)!==0)land[extra]='farm';
    const wild=spare.filter(i=>land[i]==='fallow').slice(0,3+roll(s,2));
    for(const i of wild)land[i]=recipients.includes(zone(plots[i]))?'wet':'woods';
    const links=[r,(r+3)%6].map(i=>[i,(i+1)%6]);
    return {seed:seed>>>0,water,land,links,reserve:ids.map(i=>water.includes(i)),grain:ids.map(()=>2)};
  }
  const labels={farm:'Irrigated farm',dry:'Dry farm',wet:'Wetland',marsh:'Dry marsh',woods:'Wild forest',fallow:'Fallow land'};
  function settle(w,advance=false){
    const wet=flow(w),changes=[];
    w.land=w.land.map((a,i)=>{
      const b=wet[zone(plots[i])]||w.reserve[zone(plots[i])] ? ({dry:'farm',marsh:'wet'}[a]||a):({farm:'dry',wet:'marsh'}[a]||a);
      if(b!==a)changes.push({i,from:a,to:b});
      return b;
    });
    if(advance)w.reserve=wet.map(Boolean);
    return changes;
  }
  function hasLink(w,i,j){return w.links.some(([a,b])=>(a===i&&b===j)||(a===j&&b===i))}
  return {tile,tiles,ids,names,regions,gates,markets,homes,plots,basins,zone,distance,route,shuffle,roll,generate,labels,flow,settle,hasLink};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=World;
