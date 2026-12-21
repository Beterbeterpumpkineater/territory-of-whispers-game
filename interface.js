'use strict';
((R,W,M,B,A,P)=>{
  const $=q=>document.querySelector(q), all=q=>Array.from(document.querySelectorAll(q));
  const root=$('#tw'), board=$('#board'), hand=$('#hand'), storage='tw.match.private.v1';
  const {regions,names,ids}=W;
  const details=[
    'Feed one basin with at least 4 springs.',
    'Supply at least 5 different basins.',
    'Keep at least 6 farms irrigated.',
    'Have 6 forests or wetlands in any mix.',
    'Link all markets. Losing one hub must split the rest into 3 or more groups.',
    'Link all markets so losing any one still leaves the others connected.'
  ];
  const symbols=['basin','gate','farm','woods','market','way'];
  const categories=['Water','Water','Land','Land','Roads','Roads'];
  const goalLayer=i=>i<2?'water':i<4?'land':'roads';
  const goalIcon=i=>A.icon(symbols[i],['#8ed9ed','#a2dc9f','#f1bf81'][i>>1]);
  const compare=[
    'Visit a spring and send it to a basin that already receives two.',
    'Move a spring from a basin with two inflows to an empty one.',
    'Look for watered plots you can turn into farms. Dry farms need water first.',
    'Find fallow plots or farms. Forests grow even when the basin is dry.',
    'Start with a market that has a road. Add spokes to that hub and cut routes around it.',
    'Join separate groups of markets, then close the gaps into a loop.'
  ];
  const directions=[
    'Stand on a round spring marker to redirect it. The number on a basin counts incoming springs.',
    'Stand on a spring and send spare water to an empty basin.',
    'Use a spade on a watered plot. A spring can also revive dry farms.',
    'Grow forest on a square plot, even on dry ground. Decorative trees don’t count.',
    'Build spokes at one market and cut bypasses. The game tests removing each market for you.',
    'Build loops between markets. The game tests removing each market for you.'
  ];
  const metricTips=['Springs in one basin','Basins fed','Irrigated farms','Forests and wetlands','Most groups after one closure','Markets safe to close'];
  const word=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
  const rank=n=>['first','second','third','fourth','fifth','last'][n];
  const html=(id,x)=>{$(id).innerHTML=x};
  const button=(name,value,txt,cl='',attr='')=>`<button data-do="${name}" data-v="${value}" class="${cl}" ${attr}>${txt}</button>`;
  const primary=(name,txt,disable=false)=>button(name,'',txt,'primary wide',disable?'disabled':'');
  const chip=i=>`<span class="piece" style="color:${A.inks[i]}">${A.emblem(i)}${names[i]}</span>`;
  const heading=(note,title,body='')=>`<div><div class="eyebrow">${note}</div><h2 tabindex="-1">${title}</h2>${body?'<p>'+body+'</p>':''}</div>`;
  const zone=k=>regions[W.zone(k)]||'The crossing';
  const legendKinds=['gate','basin','market','farm','woods','wet','fallow'];
  const legendLabels=['Spring','Basin','Market','Farm','Forest','Wetland','Fallow'];
  html('#legend',legendKinds.map((k,i)=>`<span>${A.icon(k,A.iconColor[k])}${legendLabels[i]}</span>`).join(''));
  let s,save,notice='',pick=null,choice=null,mode='all',zoom=1,intent=null,cursor='0,0',timer=null,preview=null,example=null;
  const blank=seed=>({version:1,seed,steps:[]});
  function load(){
    save=blank(25);
    try{
      const raw=localStorage.getItem(storage);
      if(raw){
        const game=JSON.parse(raw),restored=P.resume(game);
        save=game;s=restored;notice='Resumed on this device.';return;
      }
    }catch(_){notice='No readable save. A fresh map is open.'}
    s=M.start(save.seed);
  }
  function persist(){
    try{localStorage.setItem(storage,JSON.stringify(save));$('#saved').textContent='Saved locally'}
    catch(_){$('#saved').textContent='Session only'}
  }
  function execute(row){
    const answer=P.apply(s,row);
    save.steps.push(row);persist();return answer;
  }
  const isBlue=()=>!s.draft&&s.phase!=='over'&&M.active(s)===0;
  const walking=()=>isBlue()&&s.phase==='move';
  function path(){
    if(!walking()||!pick)return [];
    return W.route(s.pos[0],pick).slice(0,M.reach(s,0)+1);
  }
  function explain(k){
    const t=W.tile(k),w=s.w;
    if(!t){
      if(s.draft==='home'&&preview!==null)return [
        'Gold outlines mark springs you can divert. The number on a drop counts incoming springs.',
        'Gold outlines mark the nine plots you can change. Trees outside these plots are scenery.',
        'Gold outlines mark markets. Roads can link any two markets, even across rivers.'
      ][preview>>1];
      return s.draft==='home'?'Each territory has a spring, a basin and a market. The number on a drop counts incoming springs.':'Select any hex to inspect it. Arrow keys move the cursor. Enter selects.';
    }
    const {id:i,zone:z,kind}=t;
    const line=[`<strong>${A.name(w,k)}</strong>`];
    if(kind==='gate')line.push('Feeds '+regions[w.water[i]]+'. Stand here to redirect the spring.');
    else if(kind==='basin'){
      const fed=W.flow(w)[i];
      line.push(fed?word(fed,'spring')+' from '+W.ids.filter(g=>w.water[g]===i).map(g=>regions[g]).join(', ')+'.':w.reserve[i]?'Stored water lasts through this dusk.':'Empty. Redirect a spring to this region.');
    }else if(kind==='plot'){
      line.push(w.water.includes(z)?'Watered by the basin.':w.reserve[z]?'Stored water lasts through this dusk.':'No water. Only forest thrives here.');
      if(['dry','marsh'].includes(w.land[i]))line.push('A spring can restore it.');
    }else if(kind==='market'){
      const other=ids.filter(j=>W.hasLink(w,z,j)).map(j=>regions[j]);
      line.push(word(w.grain[z],'grain','grain')+' at the mill. '+(other.length?'Roads to '+other.join(', ')+'.':'No roads yet.'));
    }else line.push(z>=0?'Open ground. Move here to get closer to another site.':'Shared ground. All borders are open.');
    if(!s.draft){
      const occupants=ids.filter(id=>s.pos[id]===k);
      if(occupants.length)line.push('Here now · '+occupants.map(id=>names[id]).join(', '));
      else if(s.phase!=='over')line.push(word(W.distance(s.pos[0],k),'step')+' from Blue.');
    }
    return line.join(' ');
  }
  function draw(){
    const travel=path();
    const focusGoal=s.draft==='home'?preview:s.draft==='goal'?choice:null;
    let highlight=focusGoal===null?[]:focusGoal<2?W.gates:focusGoal<4?W.plots:W.markets;
    if(!s.draft&&mode==='land')highlight=W.plots;
    if(walking()&&!pick&&example)highlight=[example.site];
    board.innerHTML=A.paint(s,{pick,mode,cursor,choice,travel,flash:s.log.at(-1),intent,highlight});
    $('#board-number').textContent=`Map ${s.seed.toString().padStart(3,'0')} · 169 hexes`;
    html('#tile-info',explain(pick||(!s.draft&&s.pos[0])));
    for(const el of all('[data-do="layer"]'))el.setAttribute('aria-pressed',el.dataset.v===mode?'true':'false');
  }
  function heads(){
    if(s.draft){html('#seats','');return}
    const c=s.clock,gameover=s.phase==='over';
    let el=`<div class="seat"><b>Round ${c.round}</b><span class="sm">${gameover?'Complete':c.streak?'Sudden death':'Turn '+(c.index+1)+' / 6'}</span></div>`;
    c.order.forEach((id,i)=>{
      const active=id===M.active(s),past=i<c.index||gameover;
      const sub=(active?'Acting · ':'')+regions[s.home[id]];
      el+=`<div class="seat ${active?'click':past?'acted':''}" ${active?'aria-current="step"':''} title="${names[id]} · ${sub}">
        <span class="seat-order">${past?'✓':String(i+1).padStart(2,'0')}</span>
        <div><b>${chip(id)}</b><span class="sm">${sub}</span></div></div>`;
    });
    html('#seats',el);
  }
  function scores(){
    const w=s.phase==='over'?s.w:M.projected(s.w),g=R.measure(w),components=R.groups(w.links);
    const home=s.draft==='home',stage=$('.stage'),panel=$('#scoreboard');
    stage.classList.toggle('homes',home);
    if(home&&stage.firstElementChild!==panel)stage.prepend(panel);
    if(!home&&stage.lastElementChild!==panel)stage.append(panel);
    $('#goal-title').textContent=home?'Potential goals':'At dusk';
    if(home){
      $('#record-note').textContent='Preview a goal to compare starts. You’ll choose one after claiming a home.';
      html('#goals',[0,2,4,1,3,5].map(i=>{
        const v=g[i];
        return button('preview',i,`<span class="title-row">${goalIcon(i)}<b>${v.name}</b><span class="category">${categories[i]}</span></span>
          <span class="brief">${details[i]}</span>`,'goal preview cat'+(i>>1),`aria-pressed="${preview===i}"`);
      }).join(''));
      return g;
    }
    $('#record-note').textContent=s.phase==='over'?'Settled after all six turns.':'If the round ended now. Only the sixth move settles the map.';
    html('#goals',g.map(({name,count,target,done},i)=>{
      const mine=!s.draft&&s.goal[0]===i;
      const separate=i>=4&&components>1;
      const tip=separate?'Join all six markets to start scoring.':metricTips[i];
      return `<div class="goal ${mine?'mine':''}"><div class="strip"><b>${goalIcon(i)} ${name}${mine?' · You':''}</b>
        <span class="metric ${done?'done':''}">${separate?word(components,'group'):(done?'✓ ':'')+count+'/'+target}</span></div><p>${details[i]}</p>
        <span class="sm">${tip}</span></div>`;
    }).join(''));
    return g;
  }
  function phrase(l){
    const moved=l.from!==l.to;
    return l.action==='wait'?(moved?'Travelled '+word(W.distance(l.from,l.to),'step'):'Stayed in place'):M.describe(l.action);
  }
  function events(){
    $('#chronicle').hidden=!s.log.length;
    $('#log-note').textContent=word(s.log.length,'public turn')+' · Newest first';
    const list=[...s.log].reverse().map(l=>`<div class="entry"><span class="num">R${l.round}</span>
      ${chip(l.seat)}<span>${phrase(l)}</span><span class="place">${A.name(s.w,l.to).split(' · ')[0]}${W.tile(l.to).kind==='plot'?' · Plot '+(W.tile(l.to).id+1):''}</span></div>`);
    const expanded=$('#log details')?.open;
    html('#log',list.slice(0,6).join('')+(list.length>6?`<details ${expanded?'open':''}><summary>Earlier moves (${list.length-6})</summary>${list.slice(6).join('')}</details>`:''));
  }
  function territoryFacts(i,flow){
    const plots=W.plots.flatMap((k,n)=>W.zone(k)===i?[s.w.land[n]]:[]);
    const roads=ids.filter(j=>W.hasLink(s.w,i,j));
    const feed=flow[i]?word(flow[i],'inflow'):'Dry basin';
    if(preview===null)return [feed,word(plots.length,'plot'),word(roads.length,'road')].join(' · ');
    if(preview<2)return `Spring feeds ${regions[s.w.water[i]]} · ${feed}`;
    if(preview<4)return [feed,...plots.map(t=>({farm:'Farm',fallow:'Fallow',wet:'Wetland',woods:'Forest'})[t])].join(' · ');
    return roads.length?'Road to '+roads.map(j=>regions[j]).join(', '):'Isolated market · no roads';
  }
  function drafting(g){
    const {kind,round,available,counts}=M.choices(s),home=kind==='home',flow=W.flow(s.w);
    const content=home?'Start anywhere. Your home mill sets how far you move. To win, your secret goal must be the only one met after all six players act.':
      'You start in <strong>'+regions[s.home[0]]+'</strong>. Pick one secret goal. Everyone’s moves count toward it, anywhere on the map.';
    let tip='';
    if(home&&preview!==null){
      const {name,count,target}=g[preview];
      const start=preview>=4?word(R.groups(s.w.links),'market group'):count+'/'+target+' now';
      tip=`<div class="comparison" role="status">${button('unpreview','','Clear','plain')}<b>${goalIcon(preview)} ${name} · ${start}</b><p>${compare[preview]}</p></div>`;
    }
    const items=ids.map(i=>{
      const locked=!available.includes(i),n=counts[i];
      const title=home?regions[i]:R.goals[i];
      const sub=home?territoryFacts(i,flow):details[i];
      const tag=locked?'Taken':n?word(n,'rival'):'Open';
      const cls=locked?'lock':n?'':'open';
      return button('select',i,`<span><b>${home?'':goalIcon(i)+' '}${title}</b><span class="sm">${sub}</span></span><span class="tag ${cls}">${tag}</span>`,
        'pick'+(choice===i?' sel':''),locked?'disabled':`aria-pressed="${choice===i}"`);
    }).join('');
    const ready=choice!==null&&available.includes(choice);
    const claim=ready?(counts[choice]?'Draw for ':'Claim ')+(home?regions[choice]:R.goals[choice]):home?'Select a territory':'Select an objective';
    return heading(`Draft ${home?'1':'2'} of 2 · Round ${round}`,home?'Claim your territory':'Choose a secret goal',content)+
      tip+`<div class="stack">${items}</div>`+primary('claim',claim,!ready)+
      `<p class="subtle">${ready&&counts[choice]?`You have a 1 in ${counts[choice]+1} chance. `:'Open means guaranteed. '}If rivals also want it, one claimant wins a random draw. The others pick again.</p>`;
  }
  function offer(){
    const {other,offer}=s.exchange,reply=B.meeting(M.view(s,other));
    const deal=offer==='buy'?'Give one spade. Receive one grain at your mill.':'Give one carried grain. Receive one spade.';
    return heading('Private · One conversation','Meeting with '+names[other])+
      `<div class="quote" style="--speaker:${A.inks[other]}">${chip(other)}<p>“${reply}”</p></div>`+
      (offer?`<div><h3>Trade offered</h3><p>${deal} Both sides transfer immediately when you accept.</p></div>`+
       primary('confirm','Accept trade')+button('close','','Decline and move'):
       `<p>No trade on offer. A rival can swap a carried grain for a spade when a mill is short.</p>`+primary('close','End meeting and move'))+
       '<p class="subtle">Plans can change. You won’t be able to reopen this conversation.</p>';
  }
  function meeting(){
    const seats=ids.slice(1).map(i=>button('meet',i,chip(i)+`<span class="sm">${regions[s.home[i]]} · ${word(M.reach(s,i),'step')}</span>`,'pick')).join('');
    return heading('1 / 3 · Your turn','Speak to one rival','Optional. A rival may bluff. You can skip straight to the map and still move and act.')+
      primary('skip','Skip and move')+`<div class="stack">${seats}</div>`;
  }
  function tryMove(range){
    if(!example)return '';
    const {site,code,distance}=example,far=distance>range;
    const what=A.name(s.w,site);
    const action=M.describe(code);
    return `<div class="example">
      <div class="eyebrow">One option · ${distance?word(distance,'step'):'Stay here'}</div>
      <p>${far?'Walk toward ':''}<strong>${what}</strong>${far?'. On a later turn you could choose ': ' → '}<strong>${action}</strong>.</p>
      ${button('try','',far?'Preview the walk':'Preview this move','wide')}
      </div>`;
  }
  function previewAction(last,g){
    const after=structuredClone(s.w),z=W.zone(last),mine=s.goal[0];
    M.effect(after,0,last,intent);W.settle(after);
    const beforeGroups=R.groups(s.w.links),groups=R.groups(after.links);
    const changes=[],next=R.measure(after);
    const score=next[mine],delta=score.count!==g[mine].count;
    const title=mine>=4&&groups>1?'Market groups · '+beforeGroups+' → '+groups:
      score.name+' · '+(delta?g[mine].count+'/'+score.target+' → ':'')+score.count+'/'+score.target;
    if(intent.startsWith('flow')){
      const target=after.water[z];
      changes.push(regions[target]+' receives '+word(W.flow(after)[target],'spring')+'.');
    }
    if(intent==='farm'||intent==='wet'){
      if(!after.water.includes(z)&&!after.reserve[z])changes.push('This plot will stay dry until it gets water.');
    }
    if(intent==='woods')changes.push('This forest counts toward Sanctuary even on dry land.');
    if(intent.startsWith('link')){
      const who=s.home.indexOf(z);
      changes.push('Building spends one grain at '+regions[z]+'. '+(who===0?'You lose':names[who]+' loses')+' one step until it’s restocked.');
    }
    if(intent==='take')changes.push('You take one grain. Their mill loses a step.');
    if(intent==='restock')changes.push('This mill’s owner regains a step.');
    if(intent==='forge')changes.push('Your spade lets you dig farms again.');
    if(mine>=4&&groups>1)changes.push('Join all markets into one group to start scoring.');
    else if(mine>=4&&beforeGroups>1)changes.push('All markets now connect. The closure checks can run.');
    const others=next.flatMap((v,i)=>i===mine||v.count===g[i].count?[]:[v.name+' '+g[i].count+' → '+v.count]);
    if(score.done)changes.push(next.some((v,i)=>i!==mine&&v.done)?'Multiple goals qualify. No one would win yet.':'You win if this holds alone at dusk.');
    else if(next.some(v=>v.done))changes.push('Another goal already qualifies on this map.');
    if(!changes.length&&!delta)changes.push('Your goal count stays the same.');
    return `<div class="forecast" aria-live="polite"><div class="eyebrow">If the round ended after this move</div>
      <b>${title}</b><p>${changes.join(' ')}</p>${others.length?'<p>Also changes · '+others.join(' · ')+'</p>':''}</div>`;
  }
  function actions(g){
    const at=s.pos[0],range=M.reach(s,0),travel=path(),last=travel.at(-1);
    const list=[...W.gates,...W.plots,...W.markets,...W.basins].sort((a,b)=>W.distance(at,a)-W.distance(at,b));
    const sites=[...new Set([at,...list,...pick?[pick]:[]])];
    const opt=sites.map(k=>`<option value="${k}" ${k===pick?'selected':''}>${k===at?'Stay':'↦ '+W.distance(at,k)} · ${A.name(s.w,k)}</option>`).join('');
    let msg=heading('2 / 3 · Move','Plan your route',`Choose a hex or a destination below. You can walk <strong>${word(range,'step')}</strong>. Blue tiles are in reach.`)+
      (last?'':tryMove(range))+
      `<div class="stack"><label for="dest" class="sm">Destination · distance in steps</label><select id="dest"><option value="">Choose a site…</option>${opt}</select></div>`;
    if(!last)return msg+button('stay','','Stay at '+zone(at),'wide')+'<p>Move and act together. You can change your choice until you end the turn.</p>';
    const toward=pick!==last,loc=W.tile(last),d=travel.length-1;
    const act=M.options(s.w,s.home,0,last);
    const actionLabel=x=>x==='wait'?(d?'Move only':'Pass this turn'):M.describe(x);
    if(toward)msg+=`<div><h3>Walk ${word(d,'step')}</h3><p>Your route ends at <strong>${A.name(s.w,last)}</strong>, ${word(W.distance(last,pick),'step')} short of the target.</p></div>`;
    if(!act.length){
      return msg+`<p>${loc.kind==='basin'?'Redirect a spring to change this basin.':'There’s no action on this hex.'}</p>`+primary('commit',d?'Move and end turn':'Pass and end turn')+button('clear','','Change destination');
    }
    const selected=act.includes(intent)||intent==='wait';
    const opt2=[...act,'wait'].map(a=>`<option value="${a}" ${intent===a?'selected':''}>${actionLabel(a)}</option>`).join('');
    msg+=`<div class="stack divider"><label for="act" class="eyebrow">3 / 3 · Tile action</label>
      <select id="act"><option value="">Choose an action…</option>${opt2}</select></div>`;
    if(selected)msg+=previewAction(last,g);
    else if(loc.kind==='market')msg+='<p class="subtle">Connecting a road uses one grain here. You can restock a depleted mill on a later turn.</p>';
    else if(loc.kind==='gate')msg+='<p class="subtle">This spring currently feeds '+regions[s.w.water[loc.id]]+'. Choose its new basin.</p>';
    else if(loc.kind==='plot')msg+='<p class="subtle">A new use replaces whatever is on this plot.</p>';
    return msg+primary('commit',selected?actionLabel(intent)+' · End turn':'Choose a tile action',!selected);
  }
  function rival(){
    const c=s.clock,id=M.active(s),n=c.order.indexOf(0),moves=n>c.index?n-c.index:6-c.index;
    const last=s.log.at(-1);
    const info=last?`<div class="notice"><div class="eyebrow">Last move</div><p>${names[last.seat]} · ${phrase(last)} at ${zone(last.to)}</p></div>`:'';
    return heading(`Turn ${c.index+1} / 6 · Round ${c.round}`,names[id]+' moves next',
      word(moves,'move')+' until '+(n>c.index?'your turn.':'the round closes.'))+
      info+`<div class="stack">${primary('auto',timer?'Pause rivals':n>c.index?'Play to my turn':'Play to dusk')}
      ${button('step','','Watch one move','wide',timer?'disabled':'')}</div>`+
      '<p class="subtle">Rivals pause at dusk and before your turn. You can inspect the map between moves.</p>';
  }
  function player(g){
    const v=M.view(s,0),id=s.goal[0],goal=g[id],z=s.home[0];
    const groups=R.groups(s.w.links),disconnected=id>=4&&groups>1;
    const score=disconnected?groups+' market groups':goal.count+'/'+goal.target;
    const tip=disconnected?'First join the '+groups+' separate groups into one. '+(id===4?'Build spokes from one hub.':'Aim for a loop.'):
      goal.done?'Your goal qualifies. It must stand alone at dusk.':directions[id];
    const top=`<div class="yours"><div class="line"><span class="eyebrow">Blue · Your secret goal</span><span class="metric">${score}</span></div>
      <h3>${goal.name}</h3><p>${details[id]} ${tip}</p></div>`;
    const pack=`<div><div class="stat"><span>${regions[z]} mill · <b>${s.w.grain[z]}</b> grain</span><span>Travel · <b>${v.range}</b> ${v.range===1?"step":"steps"}</span></div>
      <div class="stat"><span>Carried grain <b>${s.w.stock[0]}</b></span><span>Spades <b>${s.w.tools[0]}</b></span></div></div>`;
    if(v.winner!==null){
      const winner=v.winner,result=R.goals[s.goal[winner]],title=winner===0?'You win':names[winner]+' wins';
      return heading('Round '+v.round+' · Final dusk',title)+
        `<div class="ending"><h3>${result}</h3><p>${details[s.goal[winner]]} This was the only goal standing at dusk.</p></div>`+
        (winner!==0?top:'')+'<p>All six turns resolved. The final map and public moves are still available.</p>'+
        primary('replace','Play another match');
    }
    const warning=v.warning?`<div class="warning"><b>Private warning</b><p>You qualified alongside ${v.warning.join(' and ')}. Protect your goal and disrupt ${v.warning.length===1?'the other':'the others'} by dusk.</p></div>`:'';
    const boost=v.streak?`<p class="sm">Sudden death · All players have +${M.boost(s)} movement this round.</p>`:'';
    const main=!isBlue()?rival():s.phase==='talk'?meeting():s.phase==='exchange'?offer():actions(g);
    return top+pack+warning+boost+main;
  }
  function render(options={}){
    const g=scores();
    example=walking()&&!pick?Examples.suggest(s.w,s.home,s.pos[0],s.goal[0]):null;
    heads();draw();events();
    $('#notice').textContent=notice;
    hand.innerHTML=s.draft?drafting(g):player(g);
    if(options.focus){
      const el=hand.querySelector(options.focus);
      if(el)el.focus({preventScroll:true});
    }
    if(options.scroll&&window.matchMedia('(max-width:860px)').matches)hand.scrollIntoView({block:'nearest'});
  }
  function resetSelection(){choice=null;intent=null;pick=null;preview=null;cursor=s.pos[0]||'0,0'}
  function pause(){if(timer)clearTimeout(timer);timer=null}
  function result(r){
    resetSelection();
    if(r){
      pause();
      const changes=s.dusk.map(x=>'Plot '+(x.i+1)+' became '+W.labels[x.to].toLowerCase()).join('. ');
      const firm=r.winner?names[M.view(s,0).winner]+' wins.':r.claims.length>1?
        'Several goals held. Everyone gets a full response round.':'No goal held.';
      notice=`Dusk ${r.round} · ${firm} ${changes?changes+'. ':''}`;
      if(!r.winner)notice+=names[s.clock.order[0]]+' opens. Blue goes '+rank(s.clock.order.indexOf(0))+'.';
    }else notice='';
    if(isBlue())pause();
  }
  function step(){
    if(isBlue()||s.draft||s.phase==='over'){pause();return}
    result(execute(['rival']));
  }
  function run(){
    if(!timer)return;
    step();
    if(timer)timer=setTimeout(()=>safely(run),820);
    render();
  }
  function fresh(seed){
    pause();save=blank(seed);s=M.start(seed);resetSelection();
    mode='all';notice='';persist();setZoom(1);
  }
  function setZoom(value){
    const v=$('#viewport'),prev=zoom;
    zoom=Math.min(3,Math.max(1,value));
    const ratio=zoom/prev,x=v.scrollLeft+v.clientWidth/2,y=v.scrollTop+v.clientHeight/2;
    v.style.maxHeight=(v.clientWidth*534/820*(v.clientWidth<=520?1.50:1))+'px';
    board.style.width=zoom*100+'%';
    v.scrollLeft=x*ratio-v.clientWidth/2;v.scrollTop=y*ratio-v.clientHeight/2;
    $('[data-do="out"]').disabled=zoom<=1;
    $('[data-do="in"]').disabled=zoom>=3;
  }
  function select(k){
    if(!W.tile(k))return;
    cursor=pick=k;intent=null;
    if(s.draft==='home'){
      const z=W.zone(k);
      choice=M.open(s).includes(z)?z:null;
    }
    render();
  }
  function toggle(k,wanted=$('#'+k).hidden){
    $('#'+k).hidden=!wanted;
    $('#'+k+'-btn').setAttribute('aria-expanded',String(wanted));
  }
  function handle(key,val,focused){
    let focus=null,scroll=false;
    const flow=s.draft?M.choices(s):null;
    switch(key){
      case 'guide':case 'replace':
        pause();toggle(key==='guide'?'replace':'guide',false);toggle(key);
        if(!$('#'+key).hidden)$('#'+key).scrollIntoView({block:'nearest'});
        break;
      case 'cancel':toggle('replace',false);$('#replace-btn').focus();break;
      case 'replay':case 'new':
        toggle('replace',false);
        fresh(key==='replay'?s.seed:Math.floor(Math.random()*4294967296));focus='h2';break;
      case 'layer':mode=val;draw();return;
      case 'unpreview':case 'preview':{
        if(s.draft!=='home')return;
        const i=key==='preview'?+val:preview;
        preview=preview===i?null:i;
        mode=preview===null?'all':goalLayer(preview);
        render();
        if(focused||key==='unpreview')$(`[data-do="preview"][data-v="${i}"]`)?.focus({preventScroll:true});
        return;
      }
      case 'fit':case 'in':case 'out':setZoom(key==='fit'?1:zoom+(key==='in'?.5:-.5));return;
      case 'select':
        if(!flow?.available.includes(+val))return;
        choice=+val;
        if(s.draft==='goal')mode=goalLayer(choice);
        if(s.draft==='home')pick=W.homes[choice];
        if(focused)focus='[data-do="select"][data-v="'+choice+'"]';
        break;
      case 'claim':{
        if(choice===null)return;
        const old=choice,kind=s.draft,rec=execute(['claim',choice]),labels=kind==='home'?regions:R.goals;
        resetSelection();mode='all';
        if(rec.received===-1)notice='Another player won '+labels[old]+'. Choose again from the open options.';
        else{
          const msg=old!==rec.received?'You drew the last open choice. ':rec.participants>1?'You won the draw. ':'';
          notice=msg+(kind==='home'?'Blue starts in '+regions[rec.received]+'.':'Your secret objective is '+R.goals[rec.received]+'. Blue opens the match.');
        }
        focus='h2';scroll=true;break;
      }
      case 'skip':execute(['skip']);notice='';resetSelection();focus='#dest';break;
      case 'meet':
        M.talk(s,+val);
        save.steps.push(['skip']);persist();
        notice='';focus='h2';break;
      case 'confirm':{
        const {other,offer}=s.exchange;
        P.apply(s,['trade',other,offer]);save.steps[save.steps.length-1]=['trade',other,offer];persist();
        notice='Trade completed. Both sides have already received their items.';resetSelection();focus='#dest';break;
      }
      case 'close':M.close(s);resetSelection();notice='';focus='#dest';break;
      case 'step':step();focus='[data-do="step"]';break;
      case 'auto':
        if(timer)pause();else timer=setTimeout(()=>safely(run),350);
        focus='[data-do="auto"]';break;
      case 'stay':case 'clear':pick=key==='stay'?s.pos[0]:null;intent=null;focus='#dest';break;
      case 'try':{
        if(!walking()||!example)return;
        pick=cursor=example.site;
        intent=example.distance>M.reach(s,0)?'wait':example.code;
        mode=example.code.startsWith('flow')?'water':goalLayer(s.goal[0]);
        focus='#dest';scroll=true;break;
      }
      case 'commit':{
        const here=path().at(-1);
        if(!here)return;
        const codes=M.options(s.w,s.home,0,here);
        if(!intent&&codes.length)return;
        result(execute(['play',here,codes.length?intent:'wait']));mode='all';focus='h2';scroll=true;break;
      }
    }
    render({focus,scroll});
  }
  function safely(fn){
    try{fn();$('#error').hidden=true}
    catch(err){
      pause();
      $('#error').hidden=false;$('#error').textContent='This move could not be completed. Reload to restore the last saved turn.';
      console.error(err);
    }
  }
  root.addEventListener('click',e=>safely(()=>{
    const btn=e.target.closest('button[data-do]');
    if(btn&&!btn.disabled)return handle(btn.dataset.do,btn.dataset.v,e.detail===0);
    const k=e.target.closest('[data-hex]')?.dataset.hex;
    if(k)select(k);
  }));
  root.addEventListener('change',e=>safely(()=>{
    if(e.target.id==='dest'){
      pick=e.target.value||null;intent=null;cursor=pick||s.pos[0];render({focus:'#dest'});
    }
    if(e.target.id==='act'){intent=e.target.value||null;render({focus:'#act'})}
  }));
  board.addEventListener('pointerover',e=>{
    const k=e.target.closest('[data-hex]')?.dataset.hex;
    if(k&&e.pointerType!=='touch')html('#tile-info',explain(k));
  });
  board.addEventListener('pointerleave',()=>html('#tile-info',explain(pick||(!s.draft&&s.pos[0]))));
  board.addEventListener('keydown',e=>safely(()=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if(['Enter',' '].includes(e.key)){e.preventDefault();select(cursor);return}
    const diff={ArrowUp:[e.shiftKey?1:0,-1],ArrowDown:[e.shiftKey?-1:0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if(!diff)return;
    e.preventDefault();
    const t=W.tile(cursor),next=[t.q+diff[0],t.r+diff[1]].join(',');
    if(W.tile(next)){
      cursor=next;draw();html('#tile-info',explain(cursor));
      if(zoom>1)board.querySelector('[data-hex="'+cursor+'"]').scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }));
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&timer){pause();render()}});
  window.addEventListener('resize',()=>setZoom(zoom));
  load();resetSelection();render();setZoom(1);
  if(save.steps.length)$('#saved').textContent='Saved locally';
})(Rounds,World,Match,Rivals,Atlas,Play);
