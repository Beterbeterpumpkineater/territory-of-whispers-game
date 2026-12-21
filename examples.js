'use strict';
// An optional illustration from Blue's view of the public board. Never play a move.
const Examples=((W,M,R)=>{
  function suggest(w,home,at,goal){
    const now=M.projected(w),flow=W.flow(w);
    if(R.measure(now)[goal].done)return null;
    const near=sites=>sites.slice().sort((a,b)=>W.distance(at,a)-W.distance(at,b));
    const legal=(k,a)=>M.options(w,home,0,k).includes(a);
    const option=(site,code)=>({site,code,distance:W.distance(at,site)});
    if(goal<2){
      const most=Math.max(...flow);
      for(const k of near(W.gates)){
        const source=w.water[W.zone(k)];
        if(goal===1&&flow[source]<2)continue;
        const basin=W.ids.find(i=>i!==source&&flow[i]===(goal===0?most:0));
        if(basin!==undefined)return option(k,'flow'+basin);
      }
    }
    if(goal===2){
      const wet=i=>flow[i]||w.reserve[i];
      const plot=near(W.plots).find(k=>wet(W.zone(k))&&legal(k,'farm'));
      const dry=now.land.indexOf('dry');
      if(plot!==undefined)return option(plot,'farm');
      if(dry!==-1)return option(near(W.gates)[0],'flow'+W.zone(W.plots[dry]));
      if(!w.tools[0])return option(near(W.markets)[0],'forge');
      // Water a dry plot before digging. Keep supplied farms wet elsewhere.
      const site=near(W.plots).find(k=>!wet(W.zone(k)));
      const spring=near(W.gates).find(k=>flow[w.water[W.zone(k)]]>1);
      if(site&&spring)return option(spring,'flow'+W.zone(site));
    }
    if(goal===3){
      const options=near(W.plots).filter(k=>!['woods','wet'].includes(now.land[W.tile(k).id]));
      const site=options.find(k=>now.land[W.tile(k).id]==='fallow')||options[0];
      if(site)return option(site,'woods');
    }
    if(goal>=4){
      const parts=R.groups(w.links),moves=[];
      for(const site of near(W.markets)){
        for(const code of M.options(w,home,0,site)){
          if(!code.startsWith('link')&&!(goal===4&&code.startsWith('cut')))continue;
          const after=M.projected(w);
          M.effect(after,0,site,code);
          const next=R.groups(after.links);
          if(next>parts)continue;
          const degree=i=>after.links.filter(edge=>edge.includes(i)).length;
          const shape=goal===4?Math.max(...W.ids.map(degree)):W.ids.filter(i=>degree(i)>=2).length;
          const increase=R.measure(after)[goal].count-R.measure(now)[goal].count;
          if(next<parts||increase>0||(goal===5&&parts===1&&increase===0))
            moves.push({option:option(site,code),rank:10*increase+shape});
        }
        if(legal(site,'restock'))moves.push({option:option(site,'restock'),rank:-1});
      }
      moves.sort((a,b)=>a.option.distance-b.option.distance||b.rank-a.rank);
      return moves[0]?.option||null;
    }
    return null;
  }
  return {suggest};
})(typeof World==='undefined'?require('./world'):World,typeof Match==='undefined'?require('./match'):Match,typeof Rounds==='undefined'?require('./rounds'):Rounds);
if(typeof module!=='undefined'&&module.exports)module.exports=Examples;
