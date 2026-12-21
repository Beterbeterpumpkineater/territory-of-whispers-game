'use strict';
// Replay only legal public turns, the local draft inputs and completed exchanges.
// An unfinished private meeting becomes a skip on reload. No speech is recorded.
const Play=((M,W,B)=>{
  function apply(s,row){
    if(!Array.isArray(row))throw Error('Invalid action');
    const [kind,a,b]=row;
    if(kind==='claim'&&s.draft&&W.ids.includes(a))return M.claim(s,a);
    if(!s.clock||s.phase==='over')throw Error('No active player');
    if(M.active(s)!==0){
      if(kind!=='rival')throw Error('Wait for your turn');
      return B.step(s);
    }
    if(kind==='skip')return M.talk(s,-1);
    if(kind==='trade'&&W.ids.includes(a)&&['buy','sell'].includes(b)){
      if(s.phase==='talk')M.talk(s,a);
      return M.confirm(s,a,b);
    }
    if(kind==='play'&&s.phase==='move'&&typeof a==='string'&&typeof b==='string'&&W.tile(a)&&
       (b==='wait'||M.options(s.w,s.home,0,a).includes(b))){
      M.move(s,a);
      return M.play(s,b);
    }
    throw Error('Invalid action');
  }
  function resume(record){
    const {version,seed,steps}=record;
    if(version!==1||!Number.isInteger(seed)||seed!==(seed>>>0)||!Array.isArray(steps))throw Error('No compatible save');
    const s=M.start(seed);
    for(const row of steps)apply(s,row);
    return s;
  }
  return {resume,apply};
})(typeof Match==='undefined'?require('./match.js'):Match,typeof World==='undefined'?require('./world.js'):World,typeof Rivals==='undefined'?require('./rivals.js'):Rivals);
if(typeof module!=='undefined'&&module.exports)module.exports=Play;
