const {play,PRE}=require('./sim.js');
const nats=Object.keys(PRE);
const K=+process.argv[3]||4;
function match(A,B){
  let a=0,b=0,d=0,turns=0,n=0,seat1=0,seat2=0;
  for(const na of nats)for(const nb of nats)for(let k=0;k<K;k++){
    // A plays nation na, B plays nb. Game 1: A seat1; Game 2: A seat2
    let r=play(na,nb,A,B); n++;turns+=r.turn; if(r.winner===1){a++;seat1++}else if(r.winner===2){b++;seat2++}else d++;
    r=play(nb,na,B,A); n++;turns+=r.turn; if(r.winner===2){a++;seat2++}else if(r.winner===1){b++;seat1++}else d++;
  }
  return {A,B,a,b,d,n,avgTurn:(turns/n).toFixed(1),seat1Wins:seat1,seat2Wins:seat2};
}
const pairs=(process.argv[2]||'hard:normal,normal:easy,hard:easy,hard:hard,normal:normal').split(',').map(x=>x.split(':'));
for(const [A,B] of pairs){const r=match(A,B);console.log(`${A} vs ${B}: ${A} ${r.a} (${(100*r.a/r.n).toFixed(0)}%) / ${B} ${r.b} (${(100*r.b/r.n).toFixed(0)}%) / draw ${r.d} of ${r.n} | avg turns ${r.avgTurn} | seat1 wins ${r.seat1Wins} seat2 wins ${r.seat2Wins}`);}
