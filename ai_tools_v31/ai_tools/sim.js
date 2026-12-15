const fs=require('fs'),vm=require('vm');
const ctx={console,Math};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname+'/local_engine.js','utf8')+fs.readFileSync(__dirname+'/ai.js','utf8')+';this.E=LocalEngine;this.AI=ArmorAI;',ctx);
const {E,AI}=ctx;
// presets copied from the game (1P coords)
const PRE={
 '독일':{c:4,u:[['ger_pz2',8,2],['ger_tiger1',8,3],['ger_pantherD',8,5],['ger_tiger1',8,6],['ger_pantherD',9,4],['ger_jpanther',9,3],['ger_jpanther',9,6]]},
 '미국':{c:4,u:[['usa_stuart',8,7],['usa_sherman',8,3],['usa_pershing',8,4],['usa_sherman',8,6],['usa_sherman',9,5],['usa_hellcat',9,3],['usa_hellcat',9,6]]},
 '소련':{c:5,u:[['ussr_bt7',8,1],['ussr_t3485',8,2],['ussr_is2',8,3],['ussr_is2',8,4],['ussr_is2',8,5],['ussr_t3485',9,4],['ussr_t3485',8,6],['ussr_bt7',8,8],['ussr_su100',9,3],['ussr_su100',9,5]]}};
const form=(nat,seat)=>({nation:nat,commanderIndex:PRE[nat].c,units:PRE[nat].u.map(([id,r,c])=>({tankId:id,r:seat===1?r:9-r,c:seat===1?c:9-c}))});
const rng=n=>Math.floor(Math.random()*n);
function play(n1,n2,l1,l2,opt={}){
  const f1=E.validateFormation(form(n1,1),1),f2=E.validateFormation(form(n2,2),2);
  if(!f1.ok||!f2.ok) throw new Error('bad formation '+JSON.stringify([f1,f2]));
  const units=E.createUnits({1:f1.formation,2:f2.formation});
  const b=E.createBattle(units);E.beginBattle(b);
  const lv={1:l1,2:l2},mem={1:{},2:{}};
  let steps=0,illegal=0,errs=[],maxMs=0,decs=0,totMs=0;
  while(!b.gameOver&&steps<6000){
    steps++;
    const seat=b.pending?b.pending.seat:b.currentPlayer;
    const t0=process.hrtime.bigint();
    let d=AI.decide(b,seat,lv[seat],mem[seat]);
    const ms=Number(process.hrtime.bigint()-t0)/1e6;maxMs=Math.max(maxMs,ms);totMs+=ms;decs++;
    if(!d){errs.push('null decision seat '+seat);break;}
    const msg=Object.assign({},d.msg);
    const res=E.applyAction(b,seat,msg,rng);
    if(!res.ok){illegal++;errs.push(msg.t+':'+res.code+':'+res.message);mem[seat].fails=(mem[seat].fails||0)+1;if(illegal>40)break;}
    else mem[seat].fails=0;
  }
  const res=b.result||{};
  return {winner:res.winner||0,turn:b.turn,steps,illegal,errs:errs.slice(0,3),over:b.gameOver,maxMs,avgMs:totMs/decs,plain:res.plain,
    left:[b.units.filter(u=>u.owner===1).length,b.units.filter(u=>u.owner===2).length]};
}
module.exports={play,PRE,AI,E};
if(require.main===module){
  const N=+process.argv[2]||20;
  const nats=Object.keys(PRE);
  const combos=[['hard','normal'],['normal','easy'],['hard','easy'],['normal','normal'],['hard','hard'],['easy','easy']];
  for(const [a,b2] of combos){
    let w={1:0,2:0,0:0},turns=0,ill=0,unf=0,mx=0,avg=0,errs=new Set();
    for(let i=0;i<N;i++){
      const n1=nats[i%3],n2=nats[(i>>1)%3];
      // alternate sides so seat bias cancels: odd games swap levels
      const swap=i%2===1; const r=play(n1,n2,swap?b2:a,swap?a:b2);
      const win=r.winner===0?0:(swap?(r.winner===1?2:1):r.winner);   // normalize: 1 = first-named level
      w[win]++;turns+=r.turn;ill+=r.illegal;if(!r.over)unf++;mx=Math.max(mx,r.maxMs);avg+=r.avgMs;r.errs.forEach(e=>errs.add(e));
    }
    console.log(`${a} vs ${b2}: ${a} ${w[1]} / ${b2} ${w[2]} / draw ${w[0]} | avg turns ${(turns/N).toFixed(1)} | illegal ${ill} | unfinished ${unf} | decide max ${mx.toFixed(1)}ms avg ${(avg/N).toFixed(2)}ms`,[...errs].slice(0,3).join(' ; '));
  }
}
