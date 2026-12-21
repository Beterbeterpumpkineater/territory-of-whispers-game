const R=require('../rounds'), W=require('../world'),M=require('../match'), B=require('../rivals');
const count=Number(process.argv[2])||30,limit=Number(process.argv[3])||35;
const goals=R.goals.map(()=>0),seats=goals.slice(),lengths=[],timedOut=[];
let collisions=0,total=0,first=null;
for(let n=0;n<count;n++){
 const s=M.start(n+10);
 while(s.draft){const c=M.open(s);M.claim(s,c[n%c.length])}
 let rounds=0;
 while(!s.clock.winner&&rounds<limit){
   const result=B.step(s);total++;
   if(!result)continue;
   rounds++;
   if(result.claims.length>1){
    collisions++;if(!first)first=[s.seed,rounds,result.claims];
   }
 }
 if(s.phase!=='over'){timedOut.push(s.seed);continue}
 goals[R.goals.indexOf(s.clock.winner)]++;seats[M.view(s,0).winner]++;lengths.push(rounds);
}
lengths.sort((a,b)=>a-b);
console.log({count,limit,total,collisions,first,timedOut:timedOut.length,eg:timedOut.slice(0,5),goals,seats,rounds:[lengths[0],lengths[Math.floor(lengths.length/2)],lengths.at(-1)]});
