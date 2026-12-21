'use strict';
const Match=((R,W)=>{
  const ids=W.ids, active=s=>R.active(s.clock);
  function requireThat(value,why){if(!value)throw Error(why)}
  function start(seed){
    const w=W.generate(seed);
    w.stock=ids.map(()=>0);w.tools=ids.map(()=>1);
    const s={version:1,seed:w.seed,rng:(w.seed^0x3eceab91)>>>0,w,home:ids.map(()=>-1),goal:ids.map(()=>-1),
      pos:[],clock:null,phase:'draft',draft:'home',draftRound:1,log:[],dusk:[],exchange:null,origin:null};
    prepare(s);return s;
  }
  const open=s=>ids.filter(i=>!s[s.draft].includes(i));
  // Other seats commit before the local choice. Only totals and vacancies leave this phase.
  function prepare(s){
    const available=open(s);
    s.picks=ids.map(id=>{
      if(id===0||s[s.draft][id]!==-1)return -1;
      return available.map(i=>{
        const bias=s.draft==='home'?W.flow(s.w)[i]*.6+W.plots.filter(k=>W.zone(k)===i).length*.5:
          Number(i===(s.home[id]+s.seed)%6)*.65;
        return [i,bias+W.roll(s,4096)/1500];
      }).sort((a,b)=>b[1]-a[1])[0][0];
    });
  }
  function choices(s){
    requireThat(s.draft,'Draft is closed');
    return {kind:s.draft,round:s.draftRound,available:open(s),counts:ids.map(i=>s.picks.filter(n=>n===i).length)};
  }
  function resolve(s,picks){
    requireThat(s.draft,'Draft is closed');
    const assignments=s[s.draft],available=open(s);
    requireThat(picks.length===6&&ids.every(i=>assignments[i]===-1?available.includes(picks[i]):picks[i]===-1),'Pick one open option each');
    for(const choice of available){
      const group=ids.filter(id=>picks[id]===choice);
      if(group.length)assignments[group[W.roll(s,group.length)]]=choice;
    }
    const left=open(s);
    if(left.length===1)assignments[assignments.indexOf(-1)]=left[0];
    s.draftRound++;
    if(!assignments.includes(-1)){
      if(s.draft==='home'){s.draft='goal';s.draftRound=1}
      else{
        s.draft=null;s.phase='talk';s.picks=null;
        s.pos=s.home.map(z=>W.homes[z]);s.clock=R.start(ids);
        return;
      }
    }
    prepare(s);
  }
  function claim(s,pick){
    requireThat(s.draft&&open(s).includes(pick),'That choice is already locked');
    const category=s.draft,round=s.draftRound,participants=1+s.picks.filter(k=>k===pick).length;
    s.picks[0]=pick;
    do{resolve(s,s.picks)}while(s.draft===category&&s[category][0]!==-1);
    return {category,round,pick,participants,received:s[category][0]};
  }
  const boost=s=>Math.min(3,s.clock.streak);
  const reach=(s,id)=>s.w.grain[s.home[id]]+boost(s);
  function view(s,id){
    if(s.draft)return {world:s.w,seat:id,draft:choices(s),home:s.home[id]};
    const t=s.clock,name=R.goals[s.goal[id]];
    const v={world:s.w,seat:id,home:[...s.home],pos:[...s.pos],objective:name,
      winner:t.winner===null?null:s.goal.indexOf(R.goals.indexOf(t.winner)),
      order:[...t.order],index:t.index,round:t.round,active:active(s),streak:t.streak,range:reach(s,id),
      warning:t.streak&&t.claims.includes(name)?t.claims.filter(g=>g!==name):null,
      history:s.log.slice(),phase:s.phase};
    if(s.exchange&&id===v.active)v.exchange={...s.exchange};
    return v;
  }
  // The counterparty quotes a binding exchange conditional on confirming it this turn.
  // The human can always walk away. A private answer disappears when the meeting ends.
  function quote(w,home,who,other){
    if(w.grain[home[who]]<2&&w.tools[who]&&w.stock[other])return 'buy';
    if(w.grain[home[other]]<2&&w.tools[other]&&w.stock[who])return 'sell';
    return null;
  }
  function talk(s,other){
    requireThat(s.phase==='talk','One audience per turn');
    if(other===-1){s.phase='move';return}
    const who=active(s);
    requireThat(ids.includes(other)&&other!==who,'Choose one other Strider');
    s.phase='exchange';s.exchange={other,offer:quote(s.w,s.home,who,other)};
  }
  function close(s){
    requireThat(s.phase==='exchange','No open meeting');
    s.phase='move';s.exchange=null;
  }
  function confirm(s,other,offer){
    const who=active(s),w=s.w;
    requireThat(s.phase==='exchange'&&s.exchange.other===other&&s.exchange.offer===offer&&offer&&quote(w,s.home,who,other)===offer,'Terms changed');
    const [buyer,seller]=offer==='buy'?[who,other]:[other,who];
    w.stock[seller]--;w.grain[s.home[buyer]]++;w.tools[buyer]--;w.tools[seller]++;
    close(s);
  }
  function move(s,to){
    const who=active(s);
    requireThat(s.phase==='move'&&W.tile(to)&&W.distance(s.pos[who],to)<=reach(s,who),'Destination out of reach');
    s.origin=s.pos[who];s.pos[who]=to;s.phase='act';
  }
  const pair=(i,j)=>[Math.min(i,j),Math.max(i,j)];
  const ops={farm:'Dig farm',wet:'Restore marsh',woods:'Grow forest',fallow:'Clear plot',restock:'Restock grain',take:'Take grain',forge:'Make spade',wait:'Pass'};
  function options(w,home,id,k){
    const t=W.tile(k),z=t.zone,n=t.id;
    const codes=[];
    if(t.kind==='gate')for(const j of ids)if(j!==w.water[n])codes.push('flow'+j);
    if(t.kind==='plot'){
      const old=w.land[n];
      if(w.tools[id]&&!['farm','dry'].includes(old))codes.push('farm');
      if(!['wet','marsh'].includes(old))codes.push('wet');
      if(old!=='woods')codes.push('woods');
      if(old!=='fallow')codes.push('fallow');
    }
    if(t.kind==='market'){
      if(w.grain[z]===1)codes.push('restock');
      if(home[id]!==z&&w.grain[z]===2)codes.push('take');
      if(!w.tools[id])codes.push('forge');
      for(const j of ids)if(j!==z){if(W.hasLink(w,z,j))codes.push('cut'+j);else if(w.grain[z]===2)codes.push('link'+j)}
    }
    return codes;
  }
  const describe=code=>ops[code]||({flow:'Divert to ',cut:'Cut road to ',link:'Connect to '}[code.slice(0,-1)]+W.regions[+code.at(-1)]);
  function effect(w,id,k,code){
    const {zone:z,id:i}=W.tile(k),j=+code.at(-1);
    if(code.startsWith('flow'))w.water[z]=j;
    else if(code.startsWith('link')){w.grain[z]--;w.links.push(pair(z,j))}
    else if(code.startsWith('cut'))w.links=w.links.filter(([a,b])=>a!==z||b!==j).filter(([a,b])=>a!==j||b!==z);
    else if(code==='take'){w.grain[z]--;w.stock[id]++}
    else if(code==='restock')w.grain[z]++;
    else if(code==='forge')w.tools[id]++;
    else if(code!=='wait'){
      w.land[i]=!w.water.includes(z)&&!w.reserve[z]?({farm:'dry',wet:'marsh'}[code]||code):code;
    }
  }
  function projected(w){
    const out={...w,water:w.water.slice(),land:w.land.slice(),links:w.links.slice(),grain:w.grain.slice(),stock:w.stock.slice(),tools:w.tools.slice()};
    W.settle(out);return out;
  }
  function play(s,code){
    const seat=active(s),to=s.pos[seat],from=s.origin;
    requireThat(s.phase==='act'&&(code==='wait'||options(s.w,s.home,seat,to).includes(code)),'Unavailable action');
    effect(s.w,seat,to,code);
    s.log.push({round:s.clock.round,seat,from,to,action:code});
    if(s.log.length>36)s.log.shift();
    s.origin=null;
    const verdict=R.end(s.clock,seat,()=>{
      s.dusk=W.settle(s.w,true);
      return R.measure(s.w).filter(g=>g.done).map(g=>g.name);
    });
    s.phase=s.clock.winner?'over':'talk';return verdict;
  }
  return {start,open,choices,resolve,claim,reach,boost,active,view,talk,close,confirm,move,options,describe,effect,projected,play};
})(typeof Rounds==='undefined'?require('./rounds.js'):Rounds,typeof World==='undefined'?require('./world.js'):World);
if(typeof module!=='undefined'&&module.exports)module.exports=Match;
