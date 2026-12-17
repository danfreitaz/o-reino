import * as E from '../public/js/engine.js';
import { decide, pickStyle } from '../public/js/bot.js';
const levels=['ruim','normal','bom','mestre'];
const N=+process.argv[2]||200;
let invalid=0, maxMs=0;
function play(lvA,lvB,seed,nPlayers=2){
  const rand=E.rng(seed*7+1);
  const lv=[lvA,lvB,lvB].slice(0,nPlayers);
  const g=E.newGame({players:lv.map((l,i)=>({id:'p'+i,name:l})),seed});
  const st=lv.map(()=>pickStyle(rand));
  let guard=0;
  while(g.phase!=='over'&&guard++<100){
    const v=E.viewFor(g,g.turn);
    const t0=performance.now();
    const a=decide(v,lv[g.turn],st[g.turn],rand);
    maxMs=Math.max(maxMs,performance.now()-t0);
    const r=E.applyAction(g,g.turn,a);
    if(!r.ok){invalid++; break;}
  }
  return g.result;
}
for(let i=0;i<levels.length-1;i++){
  const a=levels[i+1], b=levels[i]; let wa=0,wb=0,tie=0;
  for(let s=0;s<N;s++){
    // alterna posição
    const first=s%2===0;
    const r=first?play(a,b,s):play(b,a,s);
    const ai=first?0:1;
    if(r.tie) tie++; else if(r.winners[0]===ai) wa++; else wb++;
  }
  console.log(`${a} x ${b}: ${wa}-${wb} (empates ${tie}) em ${N}`);
}
{ let wm=0,wr=0,t=0; for(let s=0;s<N;s++){const f=s%2===0;const r=f?play('mestre','ruim',s+999):play('ruim','mestre',s+999);const mi=f?0:1; if(r.tie)t++; else if(r.winners[0]===mi)wm++; else wr++;} console.log(`mestre x ruim: ${wm}-${wr} (empates ${t})`); }
console.log('inválidas',invalid,'max ms',maxMs.toFixed(1));
