import * as E from '../engine.js'; import {makeHost,memoryDb} from '../host.js'; import assert from 'assert';
const C=t=>t.split(' ').map(x=>'23456789TJQKA'.indexOf(x[0])*4+'shdc'.indexOf(x[1]));
const nm=t=>E.handName(E.rank(C(t)));
for(const [t,w] of [['As Ks Qs Js Ts 2h 3d','Royal flush'],['As 2s 3s 4s 5s Kh Kd','Straight flush'],['Ah Ad As Ac Kd Kh 2s','Four Aces'],['Ah Ad As Kc Kd Kh 2s','Full house, Aces over Kings'],['Ah Ad As Kc Kd Qh Qs','Full house, Aces over Kings'],['2h 4h 6h 8h Th Ac As','Flush, 10 high'],['Ah 2d 3s 4c 5d 9h 9s','Straight to the 5'],['Ah Kd Qs Jc Td 2h 3s','Straight to the Ace'],['6h 6d 6s Ac Kd 2h 3s','Three 6s'],['6h 6d Ks Kc 2d 2h 3s','Two pair, Kings and 6s'],['6h 6d Ks Qc 2d 9h 3s','Pair of 6s'],['Ah Jd 9s 7c 5d 3h 2s','Ace high']])assert.equal(nm(t),w,t);
assert(E.rank(C('Ah Kd 6h 6d Ks 2c 3c'))>E.rank(C('Qh Kd 6h 6d Ks 2c 3c')));
// category frequencies for random 7-card hands vs known odds
{const f=Array(9).fill(0),N=200000;for(let i=0;i<N;i++){const s=new Set;while(s.size<7)s.add(Math.random()*52|0);f[Math.floor(E.rank([...s])/13**5)]++}
const k=[.174,.438,.235,.0483,.0462,.0303,.026,.00168,.00031];f.forEach((x,i)=>assert(Math.abs(x/N-k[i])<.1*k[i]+.0004,i+' '+x/N+' '+k[i]))}
// short all-in does not reopen raising; side pots
function mk(st){const s=E.newTable('real');st.forEach((v,i)=>{s.seats[i]={pid:'h'+i,name:'P'+i,look:0,stack:v,bet:0,total:0,in:false,cards:[],idle:0}});return s}
{const s=mk([1000,1000,130]);s.btn=2;E.startHand(s,0); // btn 0, sb1, bb2
 assert.equal(s.turn,0);assert(!E.act(s,0,'raise',100,0));assert(!E.act(s,1,'call',0,0));assert(!E.act(s,2,'raise',130,0));
 assert.equal(E.legal(s,0).raise,false);assert.equal(E.legal(s,0).owe,30);assert(E.act(s,0,'raise',500,0));E.act(s,0,'call',0,0);E.act(s,1,'call',0,0);assert.equal(s.phase,'flop')}
{const s=mk([50,200,500]);s.btn=2;E.startHand(s,0);E.act(s,0,'raise',50,0);E.act(s,1,'raise',200,0);E.act(s,2,'raise',500,0); // becomes call or raise to 500
 while(s.phase!=='done')E.act(s,s.turn,'call',0,0);
 assert.equal(s.seats.reduce((t,x)=>t+(x?x.stack:0),0),750);assert(s.seats[2].stack>=300)}
// fuzz: chips are conserved, deltas sum to zero, always ends
for(let g=0;g<6000;g++){const n=2+(Math.random()*5|0),s=mk(Array.from({length:n},()=>10+(Math.random()*400|0)));const tot=()=>s.seats.reduce((t,x)=>t+(x?x.stack:0),0);let T=tot(),D=0;
 for(let h=0;h<5;h++){if(!E.startHand(s,0))break;let c=0;while(s.phase!=='done'){if(++c>200)throw'stuck';const i=s.turn,L=E.legal(s,i),r=Math.random();
   if(r<.03){const j=Math.random()*6|0;if(s.seats[j]&&j!==i){E.leave(s,j,0);continue}}
   const e=r<.2?E.act(s,i,'fold',0,0):L.raise&&r<.45?E.act(s,i,'raise',L.min+(Math.random()<.2?L.max:Math.random()*60|0),0):E.act(s,i,'call',0,0);assert(!e,e)}
  assert.equal(s.deltas.reduce((t,d)=>t+d.d,0),0,'zero sum')
  s.deltas=[]}
}
// host: bots never cost money, stale k refused, secrets stay hidden
let now=1e6;const db=memoryDb(()=>now),H=makeHost(db,()=>now);
const a=await H({op:'new',name:'gar'});assert.equal(a.money,1000);
let r=await H({op:'sit',kind:'bots',code:a.code}),money=1000,hands=0,ups=0;const wins={};
for(let i=0;i<4000;i++){now+=1000;const t=r.table;assert(!JSON.stringify(r).includes('deck'));assert(!JSON.stringify(r).includes('"pid"'));
 for(const f of t.frames)if(f.e.t!=='win'&&f.e.t!=='reveal'&&f.s.p==='pre')f.s.seats.forEach(x=>assert(!x||!x.c||f.e.t));
 if(t.phase==='done'){hands++;assert(r.money>=money);if(r.money>money)ups++;money=r.money;r=await H({op:'next',kind:'bots',code:a.code,n:t.n,since:t.seq})}
 else{assert(t.legal);const L=t.legal;const st=t.mine.length&&E.equity(t.mine,t.now.b,2,60);r=await H({op:'act',kind:'bots',code:a.code,k:t.k,type:st>.5&&L.raise?'raise':st>.25||!L.owe?'call':'fold',amount:Math.min(L.max,L.min*2),since:t.seq})}}
console.log('bot hands',hands,'won',ups,'money/hand',((money-1000)/hands).toFixed(2));
const ev={};for(const t of Object.values(db.T))for(const f of t.state.frames)ev[f.e.a||f.e.t]=(ev[f.e.a||f.e.t]||0)+1;console.log(ev);
await assert.rejects(H({op:'act',kind:'bots',code:a.code,k:-1,type:'fold'}));
// real table: two people, zero sum, timeouts, walking away, going broke
db.P[0].money=1000;const b=await H({op:'new',name:'RAY'}),sum=()=>db.P.reduce((t,p)=>t+p.money,0);
let ra=await H({op:'sit',kind:'real',code:a.code,buyin:500}),rb=await H({op:'sit',kind:'real',code:b.code,buyin:500});
assert.equal(ra.table.phase,'idle');now+=3500;const poll=async p=>H({op:'poll',kind:'real',code:p.code,since:0});let real=0;
for(let i=0;i<600;i++){now+=1500;let acted=false;for(const p of [a,b]){let v;v=await poll(p);if(!v.table){if((await db.auth(p.code)).money<10){for(const y of [a,b])await H({op:"leave",kind:"real",code:y.code});now+=9000;db.P.forEach(x=>x.money=1000)}v=await H({op:'sit',kind:'real',code:p.code,buyin:300})}
 const L=v.table.legal;if(L){const q=Math.random();await H({op:'act',kind:'real',code:p.code,k:v.table.k,type:q<.1&&L.owe?'fold':q<.3&&L.raise?'raise':'call',amount:q<.15?L.max:L.min});assert.equal(sum(),2000);real++}}}
assert(real>300);console.log('real moves',real,db.P.map(p=>p.money));
// simultaneous requests never double-pay
for(let i=0;i<50;i++){now+=1500;const v=await poll(a),w=await poll(b);const go=[];for(const[p,x]of[[a,v],[b,w]])if(x.table&&x.table.legal)for(let j=0;j<4;j++)go.push(H({op:'act',kind:'real',code:p.code,k:x.table.k,type:'call'}).then(()=>1,()=>0));const ok=(await Promise.all(go)).reduce((x,y)=>x+y,0);assert(ok<=1,'double act');assert.equal(sum(),2000)}
// b vanishes: a keeps the pot and the table goes quiet
for(let i=0;i<60;i++){now+=2000;await poll(a)}let v=await poll(a);assert.equal(v.table?.phase??'idle','idle');assert.equal(sum(),2000);
console.log('all good');
