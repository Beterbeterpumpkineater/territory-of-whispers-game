// A match has a public turn order and public objectives. No player-to-goal mapping here.
'use strict';
const Rounds=(()=>{
  const seats=[0,1,2,3,4,5];
  const goals=['Great Lake','Shared Water','Harvest','Sanctuary','Monopoly','Free Passage'];
  function start(order){
    if(order.length!==6||!seats.every(s=>order.includes(s)))throw Error('Six distinct seats required');
    return {order:[...order],round:1,index:0,winner:null,claims:[],streak:0};
  }
  function active(t){ return t.winner===null ? t.order[t.index]:null }
  function end(t,seat,settle){
    if(t.winner!==null||active(t)!==seat)throw Error('This player cannot end this turn');
    if(t.index<5){t.index++;return null}
    // Map effects and all six goal checks share exactly one round-end snapshot.
    const claims=[...new Set(settle())];
    if(!claims.every(name=>goals.includes(name)))throw Error('Unknown objective');
    t.winner=claims.length===1?claims[0]:null;
    t.streak=claims.length>1?t.streak+1:0;
    t.claims=claims;
    const verdict={round:t.round,claims:[...claims],winner:t.winner,streak:t.streak};
    if(t.winner===null){
      t.order.push(t.order.shift());t.index=0;t.round++;
    }
    return verdict;
  }
  function groups(links,closed=-1){
    const unseen=new Set(seats);unseen.delete(closed);let n=0;
    while(unseen.size){
      const queue=[unseen.values().next().value];unseen.delete(queue[0]);n++;
      for(const v of queue)for(const [a,b] of links){
        const w=a===v?b:b===v?a:-1;
        if(unseen.delete(w))queue.push(w);
      }
    }
    return n;
  }
  function measure({water,land,links}){
    const flow=seats.map(id=>water.filter(x=>id===x).length);
    const connected=groups(links)===1;
    const splits=seats.map(i=>groups(links,i));
    const values=[Math.max(...flow),flow.filter(Boolean).length,
      land.filter(x=>x==='farm').length,land.filter(x=>x==='wet'||x==='woods').length,
      connected?Math.max(...splits):0,connected?splits.filter(n=>n===1).length:0];
    const target=[4,5,6,6,3,6];
    return goals.map((name,i)=>({name,count:values[i],target:target[i],done:values[i]>=target[i]}));
  }
  return {start,active,end,groups,measure,goals};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Rounds;
