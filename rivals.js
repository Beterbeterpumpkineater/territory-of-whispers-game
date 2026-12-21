'use strict';
// A decision receives one player's view. It never sees the draft or another assignment.
const Rivals=((R,W,M)=>{
  const {ids,regions}=W;
  function noise(v,n){
    let x=(v.world.seed^Math.imul(v.round,132177)^Math.imul(v.seat+21,3369551)^Math.imul(n,1109569))>>>0;
    x=Math.imul(x^(x>>>16),0x45d9f3b);
    x=Math.imul(x^(x>>>16),0x45d9f3b);
    return ((x^(x>>>16))>>>0)/4294967296;
  }
  function stats(w){
    const g=R.measure(w), counts=g.map(a=>a.count), parts=R.groups(w.links);
    const degree=ids.map(i=>w.links.filter(l=>l.includes(i)).length);
    const trees=w.land.filter(x=>x==='woods').length;
    return {g,scores:[
      counts[0]+.04*W.flow(w).reduce((a,x)=>a+x*x,0),
      counts[1],
      counts[2]+.37*w.land.filter(x=>x==='dry').length,
      counts[3]+.05*trees,
      .48*Math.max(...degree)+.74*(6-parts)+.24*counts[4]-.18*Math.max(0,w.links.length-5),
      .49*(6-parts)+.31*degree.filter(d=>d>=2).length+.15*counts[5]
    ]};
  }
  const sites=[...W.gates,...W.plots,...W.markets];
  function choose(v) {
    const id=v.seat,at=v.pos[id],mine=R.goals.indexOf(v.objective);
    const w=M.projected(v.world),base=stats(w);
    const hasEmergency=base.g.some((g,i)=>i!==mine&&g.done);
    const defend=hasEmergency&&(v.warning||v.index===5||noise(v,975)>.40);
    const threshold=defend?9:1.4;
    let best={value:-.15,to:at,target:at,code:'wait'},counter=0;
    for(const k of sites){
      const d=W.distance(at,k),further=Math.max(0,d-v.range),z=W.zone(k);
      const cost=further*.42+d*.075;
      // A plan to travel cannot rescue (or win) this round on its last turn.
      const outOfTime=further>0&&v.index===5;
      for(const action of M.options(w,v.home,id,k)){
        const changed=M.projected(w);M.effect(changed,id,k,action);W.settle(changed);
        const then=stats(changed);
        let score=(then.scores[mine]-base.scores[mine])*3.2;
        for(const i of ids){
          const now=then.g[i].done,before=base.g[i].done;
          if(i===mine){
            if(now&&!before)score+=outOfTime?3:8;
            if(before&&!now)score-=13;
          }else{
            if(before&&!now&&!outOfTime)score+=threshold;
            if(!before&&now)score-=3.8;
            if(i===(mine^1))score+=.46*(base.scores[i]-then.scores[i]);
          }
        }
        if(action==='restock')score+=v.home[id]===z?2.65:mine>=4?2:-2;
        if(action==='forge'&&mine===2)score+=3.9;
        if(action==='take'){
          score+=noise(v,52+z)>.62?1.8:.42;
          if(v.history.some(l=>l.seat===v.home.indexOf(z)&&l.action==='take'&&W.zone(l.to)===v.home[id]))score+=1.9;
        }
        // Travel to remote sites is a plan, never permission to act out of range.
        score=score/(1+further*.28)-cost+noise(v,++counter)*.82;
        if(score>best.value){
          const to=further?W.route(at,k)[v.range]:k;
          best={target:k,value:score,to,code:further?'wait':action};
        }
      }
    }
    return {to:best.to,code:best.code};
  }
  function meeting(v){
    // A rival describes their current intention, which may change before their move.
    const next=choose(v),zone=W.zone(next.to),code=next.code;
    const bluff=noise(v,471)<.27;
    if(bluff)return ['I plan to leave the mills alone.','I’d keep an eye on the western farms.','I want the roads kept open.'][v.round%3];
    if(code.startsWith('flow'))return 'I want to send water to '+regions[+code.at(-1)]+'.';
    if(code==='take')return 'I need grain. The mill at '+regions[zone]+' is close.';
    if(code==='farm')return 'I want to grow crops at '+regions[zone]+'.';
    if(['woods','wet'].includes(code))return 'I want more wild land in '+regions[zone]+'.';
    if(code.startsWith('cut'))return 'I would close the road from '+regions[zone]+' to '+regions[+code.at(-1)]+'.';
    if(code.startsWith('link'))return 'I want a new road between '+regions[zone]+' and '+regions[+code.at(-1)]+'.';
    return zone<0?'I’ll cross the center.':'I’ll be near '+regions[zone]+'.';
  }
  function step(s){
    if(s.phase!=='talk')throw Error('A rival can only begin a fresh turn');
    const seat=M.active(s),v=M.view(s,seat),intent=choose(v);
    M.talk(s,-1);M.move(s,intent.to);return M.play(s,intent.code);
  }
  return {choose,meeting,step};
})(typeof Rounds==='undefined'?require('./rounds.js'):Rounds,typeof World==='undefined'?require('./world.js'):World,typeof Match==='undefined'?require('./match.js'):Match);
if(typeof module!=='undefined'&&module.exports)module.exports=Rivals;
