const {E,AI}=require('./sim.js');
const NR=E.CLASS_STATS?null:null;
const fs=require('fs'),vm=require('vm');
const TANKS={'독일':{'경전차':'ger_pz2','중형전차':'ger_pantherD','중전차':'ger_tiger1','구축전차':'ger_jpanther'},'미국':{'경전차':'usa_stuart','중형전차':'usa_sherman','중전차':'usa_pershing','구축전차':'usa_hellcat'},'소련':{'경전차':'ussr_bt7','중형전차':'ussr_t3485','중전차':'ussr_is2','구축전차':'ussr_su100'}};
const ROSTER={'독일':{'중전차':2,'중형전차':2,'구축전차':2,'경전차':1},'미국':{'중전차':1,'중형전차':3,'구축전차':2,'경전차':1},'소련':{'중전차':3,'중형전차':3,'구축전차':2,'경전차':2}};
const rnd=n=>Math.floor(Math.random()*n);
function randForm(seat){
  const nat=['독일','미국','소련'][rnd(3)];
  const types=[];for(const [t,n] of Object.entries(ROSTER[nat]))for(let i=0;i<n;i++)types.push(t);
  types.sort(()=>Math.random()-.5);
  const cnt=1+rnd(types.length);const chosen=types.slice(0,cnt);
  const rows=seat===1?[8,9]:[0,1];const cells=[];for(const r of rows)for(let c=0;c<10;c++)cells.push([r,c]);cells.sort(()=>Math.random()-.5);
  return {nation:nat,commanderIndex:rnd(cnt),units:chosen.map((t,i)=>({tankId:TANKS[nat][t],r:cells[i][0],c:cells[i][1]}))};
}
const levels=['easy','normal','hard'];
let games=0,illegal=0,unfinished=0,errs=new Set(),maxMs=0,res={0:0,1:0,2:0};
const N=+process.argv[2]||300;
for(let g=0;g<N;g++){
  const f1=E.validateFormation(randForm(1),1),f2=E.validateFormation(randForm(2),2);
  if(!f1.ok||!f2.ok){console.log('bad gen',f1,f2);continue}
  const b=E.createBattle(E.createUnits({1:f1.formation,2:f2.formation}));E.beginBattle(b);
  const lv={1:levels[rnd(3)],2:levels[rnd(3)]},mem={1:{},2:{}};let steps=0;
  while(!b.gameOver&&steps<8000){steps++;
    const seat=b.pending?b.pending.seat:b.currentPlayer;
    const t0=process.hrtime.bigint();const d=AI.decide(b,seat,lv[seat],mem[seat]);maxMs=Math.max(maxMs,Number(process.hrtime.bigint()-t0)/1e6);
    if(!d){errs.add('null decision');break}
    const r=E.applyAction(b,seat,d.msg,n=>Math.floor(Math.random()*n));
    if(!r.ok){illegal++;errs.add(d.msg.t+':'+r.code+':'+r.message);mem[seat].fails=(mem[seat].fails||0)+1;if(mem[seat].fails>8)break}else mem[seat].fails=0;
  }
  games++;if(!b.gameOver)unfinished++;res[(b.result||{}).winner||0]++;
}
console.log(`games ${games} | illegal ${illegal} | unfinished ${unfinished} | winners p1/p2/draw ${res[1]}/${res[2]}/${res[0]} | decide max ${maxMs.toFixed(1)}ms`,[...errs].slice(0,5));
