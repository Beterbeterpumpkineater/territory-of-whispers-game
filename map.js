'use strict';
// Presentational map. Distances and action sites come exclusively from World.
const Atlas=((W)=>{
  const inks=['#89bdff','#85da9c','#c7a1f9','#fb9583','#f0d466','#ffa85d'];
  const tones=['#9fa966','#838f58','#869a72','#608878','#879b92','#b6a36b'];
  const symbols={
    gate:'<path d="M-8 7V-5L0-9 8-5V7M-9-4H9M-4-2V5M4-2V5M-8 6Q-4 3 0 6T8 6"/>',
    basin:'<path d="M0-9C-4-3-7 0-7 3a7 7 0 0 0 14 0Q7 0 0-9ZM-3 3Q-3 6 1 6"/>',
    market:'<path d="M-9-2L-6-8H6L9-2Q7 2 4 0Q1 3 0 0Q-4 3-5 0Q-8 1-9-2ZM-7 1V8H7V1M-3 8V4H2V8"/>',
    farm:'<path d="M-8 8L6-6M-5 5L-6 0-4-1-2 2M-1 1L-2-4 0-5 2-2M3-3Q2-8 8-8Q8-3 3-3ZM-5 5L0 6 1 4-2 2M-1 1L4 2 5 0 2-2"/>',
    woods:'<path d="M0-9L-6-1H-3L-8 5H8L3-1H6ZM0 5V9"/>',
    wet:'<path d="M-9 5Q-6 3-3 5T3 5T9 5M0 4V-8M-4 4L-6-4M4 4L7-3M-2-6V-9M5-4L7-7"/>',
    fallow:'<path d="M-8 0L0-6 8 0 0 5ZM-8 4L0 9 8 4"/>',
    home:'<path d="M-9-1L0-9 9-1M-7-2V8H-2V2H2V8H7V-2"/>',
    ground:'<path d="M0-8L8-4V4L0 8-8 4V-4Z"/>',
    way:'<path stroke-dasharray="3 4" d="M-9 5Q-2-6 8 0"/>',
    spade:'<path d="M-5 6L6-5M3-8L6-5 9-8 6-10ZM-7 0L-2 5Q-4 9-10 9Q-10 3-7 0Z"/>',
  };
  const stamps=[
    'M-9-2Q-5-6 0-2T9-2M-9 3Q-5-1 0 3T9 3',
    'M-7-7L-4 0-7 7M7-7L4 0 7 7M0-8V8',
    'M2 0a2 2 0 1 1-2-2a4 4 0 1 1-4 4a6 6 0 1 1 6 6',
    'M-9 4L-6-5-3 3 0-8 3 3 6-5 9 4M-7 7H7',
    'M0 6L-9-5 0-1 9-5ZM0-1V-6',
    'M-9-6L0 7 9-6M-9-6L0-1 9-6M0-1V7'
  ];
  const shape=(kind,c)=>`<g stroke="${c}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none">${symbols[{marsh:'wet',dry:'farm'}[kind]||kind]||symbols.ground}</g>`;
  const icon=(kind,c='currentColor')=>`<svg aria-hidden="true" width="20" height="20" viewBox="-12 -12 24 24">${shape(kind,c)}</svg>`;
  const emblem=i=>`<svg aria-hidden="true" width="20" height="20" viewBox="-12 -12 24 24"><path fill="none" stroke="${inks[i]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" d="${stamps[i]}"/></svg>`;
  const bare=([q,r])=>[410+48*(q+r*.5),263+29*r];
  const round=x=>Math.round(x*10)/10;
  const hex=([x,y],w=24,h=19.34)=>[[x,y-h],[x+w,y-h/2],[x+w,y+h/2],[x,y+h],[x-w,y+h/2],[x-w,y-h/2]];
  const points=a=>a.map(([x,y])=>round(x)+','+round(y)).join(' ');
  const poly=(p,color,attr='')=>`<polygon points="${points(p)}" fill="${color}" ${attr}/>`;
  const edge=(p,color,w,attr='')=>`<polyline points="${points(p)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${attr}/>`;
  const text=(x,y,str,attr='')=>`<text x="${x}" y="${y}" text-anchor="middle" ${attr}>${str}</text>`;
  const group=(x,y,html,scale=1)=>`<g transform="translate(${round(x)} ${round(y)}) scale(${scale})">${html}</g>`;
  const noise=(q,r,i,seed)=>{const n=Math.sin(q*74+r*354+i*214+seed%9999)*421.99;return n-Math.floor(n)};
  const orbit=[ [1,-1],[1,0],[0,1],[-1,1],[-1,0],[0,-1] ];
  const marks=[[652,439],[410,508],[163,439],[190,93],[410,21],[635,93]];
  const iconColor={gate:'#83dafa',market:'#fac78a',wet:'#8be5d4',farm:'#ffdb77',woods:'#92dc92',
    dry:'#dec59b',marsh:'#dec59b',fallow:'#e0d9bf',basin:'#8fe2ff'};
  function name(w,k){
    const t=W.tile(k);
    if(!t)return 'Select a hex';
    const region=W.regions[t.zone]||'The crossing';
    switch(t.kind){
      case 'plot':return region+' · '+W.labels[w.land[t.id]]+' '+(t.id+1);
      case 'gate':return region+' · Spring';
      case 'market':return region+' · Market';
      case 'basin':return region+' · Basin';
      default:return region+(t.zone>=0?' · '+(W.homes.includes(k)?'Landing':'Hillside'):'');
    }
  }
  function base(w){
    const centers=new Map(),groups=[],boundaries=[],wall=[];
    let out=`<defs>
      <radialGradient id="back"><stop offset=".2" stop-color="#344443"/><stop offset="1" stop-color="#131b20"/></radialGradient>
      <linearGradient id="rim" x2=".3" y2="1"><stop stop-color="#aab7ad"/><stop offset="1" stop-color="#485b5c"/></linearGradient>
      <pattern width="5" height="5" patternUnits="userSpaceOnUse" id="hatch"><path d="M0 5L5 0" stroke="#dce7c4" opacity=".13"/></pattern>
      <path id="pine" d="M-1 1V-3H-5L-2-8H-4L0-15L4-8H2L5-3H1V1Z" fill="#2c5851"/>
      <g id="ridge"><path d="M-13 0L-1-18L13 1L0 4Z" fill="#abb7ab"/><path d="M-1-18L13 1L0 4Z" fill="#516467"/><path d="M-1-18L5-10L0-12L-1-9L-5-11Z" fill="#ebedda"/></g>
    </defs><rect x="-500" y="-300" width="2000" height="1200" fill="url(#back)"/>
    <g fill="none" stroke-width=".7" stroke="#93acaf" opacity=".14">`;
    for(let i=0;i<19;i++)out+=poly(hex([410,263],382+i*7,308+i*5),'none');
    out+='</g>';
    for(const t of W.tiles){
      const {q,r,zone:z,key:k}=t,[x,b]=bare([q,r]),n=noise(q,r,1,w.seed);
      const edgeTile=Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))===7;
      const site=t.kind!=='ground'||W.homes.includes(k)||z<0;
      const cliffs=!site&&(edgeTile?n>.54:n>.87);
      const h=site?2:Math.floor(n*4+Number(cliffs)*6);
      const y=b-h,face=hex([x,y]),shade=z<0?'#bca876':tones[z];
      centers.set(k,[x,y]);
      let panel='';
      for(const j of [1,2,3,4]){
        const p=face[j],v=face[j+1];
        panel+=poly([p,v,[v[0],v[1]+h+14],[p[0],p[1]+h+14]],j<3?'#30454a':'#516464');
      }
      panel+=poly(face,shade,'stroke="#1a2f32" stroke-width="1.0"');
      panel+=poly(face,n>.5?'#efe6ac':'#2e4542',`opacity="${Math.abs(n-.5)*.44}"`);
      panel+=poly([face[0],face[1],[x+4,y+3],face[5]],'#f0f6ce','opacity=".1"');
      panel+=edge([face[5],face[0],face[1]],'#d2dfbb',.85,'opacity=".6"');
      if(cliffs){
        panel+=group(x-7,y+4,'<use href="#ridge"/>',.83)+group(x+5,y+4,'<use href="#ridge"/>',1.12);
      }else if(!site && (n<.34||z===3&&n<.8)){
        for(const [dx,dy,v] of [[-6,1,.86],[3,0,1.2],[9,6,.73],[-4,8,.88]]){
          panel+=group(x+dx,y+dy,'<use href="#pine"/><path d="M0-15L-4-8H-2L-5-3H0Z" fill="#5b8970"/>',v);
        }
      }else if(!site){
        for(let j=0;j<4;j++){
          const a=x+(noise(q,r,j,w.seed)-.5)*25,b=y+(noise(q,r,j+3,w.seed)-.5)*17;
          panel+=edge([[a,b],[a-1,b-3],[a+1,b],[a+3,b-2]],'#465e44',.95,'opacity=".72"');
        }
      }
      for(let j=0;j<6;j++){
        const [i,l]=orbit[j],next=W.tile([q+i,r+l].join(',')),to=face[(j+1)%6],from=face[j];
        if(!next){
          const dy=j===0||j===5?-14:-3;
          const cap=[[from[0],from[1]+dy],[to[0],to[1]+dy]];
          const ramp=poly([from,to,...cap.slice().reverse()],'url(#rim)')+edge(cap,'#b2c0b3',3)+edge([from,to],'#435b5f',1.3);
          if(dy===-14)panel+=ramp;else wall.push(ramp);
        }else if(next.zone!==z&&z>next.zone){
          const other=bare([q,r]);
          boundaries.push(edge([hex(other)[j],hex(other)[(j+1)%6]],'#f7eabb',1.8,'opacity=".88" stroke-dasharray="4 3" transform="translate(0 -2)"'));
        }
      }
      groups.push(panel);
    }
    return {centers,out:out+groups.join('')+wall.join('')+boundaries.join('')};
  }
  const label=(w,k)=>W.tile(k).kind==='plot'?w.land[W.tile(k).id]:W.tile(k).kind;
  let cached;
  function paint(s,{pick=null,mode='all',cursor=null,choice=null,travel=[],flash=null,intent=null,highlight=[]}={}){
    const w=s.w, live=!s.draft, focus=W.tile(pick), custom=typeof choice==='number'&&s.draft==='home'?choice:null;
    if(!cached||cached.seed!==w.seed)cached={seed:w.seed,...base(w)};
    const pt=k=>cached.centers.get(k), flow=W.flow(w);
    let out=cached.out;
    const atMove=live&&s.phase==='move';
    for(const t of W.tiles){
      if(t.zone===custom)out+=poly(hex(pt(t.key)),'#fff9c9','opacity=".26" stroke="#ede7b1"');
      if(atMove&&W.distance(s.pos[0],t.key)<=Match.reach(s,0)){
        out+=poly(hex(pt(t.key)),'#639ded','opacity=".40" stroke="#b3dbff" stroke-width="1.3"');
      }
    }
    const line=(start,end,c,width,bend=0,extra='')=>{
      const [x,y]=pt(start),[u,v]=pt(end);
      const d=`M${x},${y} Q${(x+u)/2-(v-y)*bend} ${(y+v)/2+(u-x)*bend} ${u} ${v}`;
      return `<path d="${d}" stroke="#17282c" fill="none" stroke-width="${width+2.5}" opacity=".78"/><path d="${d}" stroke="${c}" fill="none" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
    };
    if(mode==='all'||mode==='roads'){
      for(const [i,j] of w.links){
        const relevant=focus?.kind==='market'&&[i,j].includes(focus.id);
        out+=line(W.markets[i],W.markets[j],relevant?'#fff2ac':'#e5b578',relevant?4:3,.10,'stroke-dasharray="6 4"');
      }
    }
    if(mode==='all'||mode==='water'){
      for(const i of W.ids){
        const dest=w.water[i],a=W.gates[i],b=W.basins[dest];
        const relevant=focus?.kind==='gate'?focus.id===i:focus?.kind==='basin'?focus.id===dest:null;
        out+=`<g opacity="${relevant===false?.27:mode==='water'||relevant?.99:.8}">`;
        out+=line(a,b,relevant?'#c1f7ff':'#6dcce7',relevant?6:4,(i%2?.08:-.1));
        out+='</g>';
      }
    }
    if(intent&&travel.length){
      const end=travel.at(-1),dest=+intent.at(-1);
      if(intent.startsWith('flow'))out+=line(end,W.basins[dest],'#fffeb9',4,W.zone(end)%2?.08:-.1,'stroke-dasharray="3 6"');
      if(intent.startsWith('link')||intent.startsWith('cut'))out+=line(end,W.markets[dest],intent.startsWith('cut')?'#ff8b79':'#fffeb9',3,.10,'stroke-dasharray="3 6"');
    }
    if(flash&&live&&mode==='all'&&!atMove&&flash.from!==flash.to){
      out+=edge(W.route(flash.from,flash.to).map(pt),inks[flash.seat],3.8,'stroke-dasharray="3 6"');
    }
    for(const k of highlight){
      out+=poly(hex(pt(k),21,17),'#fff5ac','class="hint-site" fill-opacity=".18" stroke="#172525" stroke-width="4"');
      out+=poly(hex(pt(k),21,17),'none','stroke="#fff4aa" stroke-width="2.5"');
    }
    if(pick&&focus)out+=poly(hex(pt(pick)),'#f5eca6','fill-opacity=".25" stroke="#fff7bf" stroke-width="2.75"');
    if(travel.length){
      const dest=travel.at(-1),pts=travel.map(pt);
      if(travel.length>1){
        out+=edge(pts,'#182535',6)+edge(pts,'#f1f8ff',3,'stroke-dasharray="3 5"');
      }
      out+=poly(hex(pt(dest),21,16.25),'#b6d9ff','stroke="#fff" stroke-width="2.3" fill-opacity=".3"');
    }
    for(const t of W.tiles){
      const {key:k,kind,id}=t,[x,y]=pt(k);
      if(k==='0,0'){
        out+=group(x,y,`<path d="M-12 0L0-9 12 0 0 9ZM0-9V9M-12 0H12" fill="#566659" stroke="#eddfaa"/>`);continue;
      }
      if(kind==='ground')continue;
      const cat=label(w,k),color=iconColor[cat];
      const bg=kind==='gate'?'#15394a':kind==='market'?'#473729':'#233331';
      if(kind==='basin'){
        const filled=flow[id]>0,stored=!filled&&w.reserve[id];
        out+=group(x,y,`<ellipse rx="17" ry="11.5" stroke="${filled?'#b2edf4':stored?'#85b9c1':'#ddc684'}" stroke-width="1.6" fill="${filled?'#146481':stored?'#385a6a':'#5b5140'}"/>
        ${shape('basin',filled?'#beebf8':'#d7cfb1').replace('<g ','<g transform="translate(-6 0) scale(.65)" ')}
        ${text(5,4,flow[id],'fill="#fff" font-size="12" font-weight="700"')}`);
        continue;
      }
      const border=kind==='plot'?'<rect x="-12" y="-12" width="24" height="24" rx="4"':kind==='market'?'<path d="M-14 6V-7L0-14 14-7V6L0 14Z"':'<circle r="13"';
      const filled=border+` fill="${bg}" stroke="${color}" stroke-width="1.6"/>`;
      const pips=kind==='market'?Array.from({length:w.grain[id]},(_,a)=>`<circle cx="${w.grain[id]===1?0:a*8-4}" cy="12.7" r="3.1" fill="#ffe091" stroke="#342a20" stroke-width="1.1"/>`).join(''):'';
      const dry=['dry','marsh'].includes(cat)?'<path d="M-8 9L8-9" stroke="#e6b38b" stroke-width="2.2"/>':'';
      out+=group(x,y,filled+shape(cat,color)+pips+dry);
    }
    if(live){
      for(const k of new Set(s.pos)){
        const [x,y]=pt(k),players=W.ids.filter(id=>s.pos[id]===k);
        if(players.includes(0))players.push(players.shift());
        players.forEach((i,j)=>{
          const onSite=W.tile(k).kind!=='ground',dx=players.length>1?(j-(players.length-1)/2)*14:0;
          const up=(onSite?19:3)+(players.length>1&&j%2?12:0),color=inks[i],active=Match.active(s)===i;
          out+=group(x+dx,y-up,`<ellipse cy="${up+3}" rx="11" ry="4.5" opacity=".4" fill="#121921"/>
            <path d="M-9 4L0 ${up+4}L9 4Z" fill="${color}" stroke="#162326"/>
            <circle cy="-5" r="14.8" fill="#172028" stroke="${active?'#fff':color}" stroke-width="${active?3:2}"/>
            <circle cy="-5" r="11.8" fill="${color}"/>
            <path transform="translate(0 -5)" stroke-linecap="round" stroke-linejoin="round" d="${stamps[i]}" fill="none" stroke="#101c24" stroke-width="2.1"/>`);
        });
      }
    }
    for(const i of W.ids){
      const [x,y]=marks[i],owner=live?s.home.indexOf(i):s.home[0]===i?0:-1;
      const c=owner>=0?inks[owner]:custom===i?'#fee493':'#dbdbce';
      const size=W.regions[i].length*7.6+(owner!==-1?36:18),locked=s.draft==='home'&&s.home.includes(i);
      out+=group(x,y,`<g opacity="${locked?.6:1}"><rect x="${-size/2}" y="-12" width="${size}" height="24" fill="#142024" stroke="${c}" stroke-width="${custom===i?2:1}" rx="3"/>
       ${owner===-1?'':`<path transform="translate(${11-size/2} 0) scale(.8)" stroke="${c}" stroke-width="2.2" fill="none" d="${stamps[owner]}"/>`}
       ${text(owner===-1?0:9,4.3,W.regions[i],`fill="${c}" font-weight="600" font-size="13"`)}</g>`);
    }
    // Hit polygons stay on top, so no stroke, road or decorative landmark blocks a selection.
    for(const t of W.tiles){
      out+=`<polygon data-hex="${t.key}" points="${points(hex(pt(t.key)))}" fill="transparent"><title>${name(w,t.key)}</title></polygon>`;
    }
    if(cursor&&W.tile(cursor))out+=poly(hex(pt(cursor),22,17),'none','class="keyboard" stroke="#fff" stroke-width="2" stroke-dasharray="5 2"');
    return out;
  }
  return {paint,icon,emblem,name,inks,iconColor};
})(World);
