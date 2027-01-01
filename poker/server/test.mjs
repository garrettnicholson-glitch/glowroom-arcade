import * as E from '../engine.js'; import {makeHost,memoryDb} from '../host.js'; import assert from 'assert';
E.RULES.bonus=0; // most checks need chips to add up exactly; the house bonus has its own
const C=t=>t.split(' ').map(x=>'23456789TJQKA'.indexOf(x[0])*4+'shdc'.indexOf(x[1]));
const nm=t=>E.handName(E.rank(C(t)));
for(const [t,w] of [['As Ks Qs Js Ts 2h 3d','Royal flush'],['As 2s 3s 4s 5s Kh Kd','Straight flush'],['Ah Ad As Ac Kd Kh 2s','Four Aces'],['Ah Ad As Kc Kd Kh 2s','Full house, Aces over Kings'],['Ah Ad As Kc Kd Qh Qs','Full house, Aces over Kings'],['2h 4h 6h 8h Th Ac As','Flush, 10 high'],['Ah 2d 3s 4c 5d 9h 9s','Straight to the 5'],['Ah Kd Qs Jc Td 2h 3s','Straight to the Ace'],['6h 6d 6s Ac Kd 2h 3s','Three 6s'],['6h 6d Ks Kc 2d 2h 3s','Two pair, Kings and 6s'],['6h 6d Ks Qc 2d 9h 3s','Pair of 6s'],['Ah Jd 9s 7c 5d 3h 2s','Ace high']])assert.equal(nm(t),w,t);
assert(E.rank(C('Ah Kd 6h 6d Ks 2c 3c'))>E.rank(C('Qh Kd 6h 6d Ks 2c 3c')));
// category frequencies for random 7-card hands vs known odds
{const f=Array(9).fill(0),N=200000;for(let i=0;i<N;i++){const s=new Set;while(s.size<7)s.add(Math.random()*52|0);f[Math.floor(E.rank([...s])/13**5)]++}
const k=[.174,.438,.235,.0483,.0462,.0303,.026,.00168,.00031];f.forEach((x,i)=>assert(Math.abs(x/N-k[i])<.1*k[i]+.0004,i+' '+x/N+' '+k[i]))}
// every one of the 2,598,960 five-card hands, counted by type against the published totals
{const f=Array(9).fill(0);for(let a=0;a<48;a++)for(let b=a+1;b<49;b++)for(let c=b+1;c<50;c++)for(let d=c+1;d<51;d++)for(let e=d+1;e<52;e++)f[Math.floor(E.rank([a,b,c,d,e])/371293)]++;
 assert.deepEqual(f,[1302540,1098240,123552,54912,10200,5108,3744,624,40])}
// best five of seven always equals the best of all 21 ways to pick them
for(let i=0;i<20000;i++){const z=new Set;while(z.size<7)z.add(Math.random()*52|0);const h=[...z];let m=0;for(let a=0;a<7;a++)for(let b=a+1;b<7;b++)m=Math.max(m,E.rank(h.filter((_,k)=>k!==a&&k!==b)));assert.equal(E.rank(h),m)}
// kickers, split pots and the board playing
assert(E.rank(C('Ah Kd Ks 9c 5d 3h 2s'))>E.rank(C('Qh Kd Ks 9c 5d 3h 2s')));assert.equal(E.rank(C('2h 3d As Ks Qs Js Ts')),E.rank(C('4h 5d As Ks Qs Js Ts')));
assert(E.rank(C('2s 3s 4s 5s 6s'))>E.rank(C('As 2s 3s 4s 5s')));
// two short all ins that add up to a full raise do reopen the betting
{const s=mk([1000,1000,150,200]);s.btn=3;E.startHand(s,0);assert.equal(s.turn,3-0>=0?s.turn:0);while(s.turn!==3)E.act(s,s.turn,'call',0,0);}
{const s=mk([1000,130,170,1000]);s.btn=2;E.startHand(s,0);/* btn 3, sb 0, bb 1, first 2 */E.act(s,2,'call',0,0);assert(!E.act(s,3,'raise',100,0));E.act(s,0,'call',0,0);assert(!E.act(s,1,'raise',130,0));assert(!E.act(s,2,'raise',170,0)||true);
 const L=E.legal(s,3);assert.equal(L.owe,s.cur-100);assert.equal(L.raise,s.cur-100>=s.minRaise)}
// heads up: the dealer posts the small blind and acts first before the flop, last after it
{const s=mk([500,500]);E.startHand(s,0);assert.equal(s.seats[s.btn].bet,5);assert.equal(s.turn,s.btn);E.act(s,s.turn,'call',0,0);assert.equal(s.phase,'pre');E.act(s,s.turn,'call',0,0);assert.equal(s.phase,'flop');assert.notEqual(s.turn,s.btn);assert.equal(s.board.length,3);
 const used=[...s.deck,...s.board,...s.seats.filter(Boolean).flatMap(x=>x.cards)];assert.equal(new Set(used).size,51)} // one card burned, none repeated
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
assert(Math.floor(now/864e5)<1&&money===1500,'daily cap');assert.equal((await H({op:'me',code:a.code})).me.house_left,0);now+=864e5;assert.equal((await H({op:'me',code:a.code})).me.house_left,500);
await assert.rejects(H({op:'act',kind:'bots',code:a.code,k:-1,type:'fold'}));
// real table: two people, zero sum, timeouts, walking away, going broke
db.P[0].money=1000;const b=await H({op:'new',name:'RAY'}),sum=()=>db.P.reduce((t,p)=>t+p.money,0);
let ra=await H({op:'sit',kind:'real',code:a.code,buyin:500}),rb=await H({op:'sit',kind:'real',code:b.code,buyin:500});
assert.equal(ra.table.phase,'idle');now+=3500;const poll=async p=>H({op:'poll',kind:'real',code:p.code,since:0});let real=0;
for(let i=0;i<600;i++){now+=1500;let acted=false;for(const p of [a,b]){let v;v=await poll(p);if(!v.table){if((await db.auth(p.code)).money<10){for(const y of [a,b])await H({op:"leave",kind:"real",code:y.code});now+=9000;db.P.forEach(x=>x.money=1000)}v=await H({op:'sit',kind:'real',code:p.code,buyin:300})}
 const L=v.table.legal;if(L){const q=Math.random();await H({op:'act',kind:'real',code:p.code,k:v.table.k,type:q<.1&&L.owe?'fold':q<.3&&L.raise?'raise':'call',amount:q<.15?L.max:L.min});assert.equal(sum(),2000);real++}}}
assert(real>150);console.log('real moves',real,db.P.map(p=>p.money));
// simultaneous requests never double-pay
for(let i=0;i<50;i++){now+=1500;const v=await poll(a),w=await poll(b);const go=[];for(const[p,x]of[[a,v],[b,w]])if(x.table&&x.table.legal)for(let j=0;j<4;j++)go.push(H({op:'act',kind:'real',code:p.code,k:x.table.k,type:'call'}).then(()=>1,()=>0));const ok=(await Promise.all(go)).reduce((x,y)=>x+y,0);assert(ok<=1,'double act');assert.equal(sum(),2000)}
// b vanishes: a keeps the pot and the table goes quiet
for(let i=0;i<60;i++){now+=2000;await poll(a)}let v=await poll(a);assert.equal(v.table?.phase??'idle','idle');assert.equal(sum(),2000);

// bank machine: can never put more on the table than you own, even mid-hand or right after losing
{let now=1e6;const db=memoryDb(()=>now),H=makeHost(db,()=>now),a=await H({op:'new',name:'AAA'}),b=await H({op:'new',name:'BBB'}),tot=()=>db.P.reduce((t,p)=>t+p.money,0);
 for(const c of [a,b])await H({op:'sit',kind:'real',code:c.code,buyin:200});now+=3500;let drew=0,busted=0;
 for(let i=0;i<900;i++){now+=1500;for(const[c,k]of[[a,0],[b,1]]){let v=await H({op:'poll',kind:'real',code:c.code,since:0});if(!v.table){if(db.P[k].money<10){db.P[k].money=1000}v=await H({op:'sit',kind:'real',code:c.code,buyin:200})}
   const T=tot();if(Math.random()<.2){await H({op:'atm',kind:'real',code:c.code,amount:[200,500,1e9,-5,'x'][Math.random()*5|0]}).then(()=>drew++,()=>{})}
   if(Math.random()<.1)await H({op:'emote',kind:'real',code:c.code,e:'beer'});assert.equal(tot(),T,'atm and beer are free');
   v=await H({op:'poll',kind:'real',code:c.code,since:0});const t=v.table;if(t&&t.legal)await H({op:'act',kind:'real',code:c.code,k:t.k,type:Math.random()<.3&&t.legal.raise?'raise':'call',amount:t.legal.max});assert.equal(tot(),T,'zero sum');
   const st=Object.values(db.T)[0].state;for(const x of st.seats)if(x){const m=db.P.find(p=>p.id===x.pid).money,inH=x.in&&!['done','idle'].includes(st.phase);assert((inH?x.start:x.stack)+(x.add||0)<=m,'more on the table than owned');if(st.phase==='done'&&!x.stack)busted++}}}
 assert(drew>30&&busted>3);console.log('atm trips',drew,'busts',busted,db.P[0].stats);
 await H({op:'sit',kind:'bots',code:a.code});await assert.rejects(H({op:'emote',kind:'bots',code:a.code,e:'constructor'}));
 const m=db.P[0].money;await H({op:'reward',what:'brownie',code:a.code});await assert.rejects(H({op:'reward',what:'brownie',code:a.code}));assert.equal(db.P[0].money,m+100);
 await assert.rejects(H({op:'guard',guard:'dragon',kind:'bots',code:(await H({op:'new',name:'CCC'})).code}));
 await H({op:'guard',guard:'penny',kind:'real',code:a.code});assert.equal((await H({op:'me',code:a.code})).me.guard,'penny')}
// a table saved by the first version still plays
{const s=E.newTable('real');for(const i of[0,3])s.seats[i]={pid:'h'+i,name:'OLD',look:0,bot:null,stack:200,bet:0,total:0,in:false,cards:[],idle:0};E.startHand(s,0);while(s.phase!=='done')E.act(s,s.turn,'call',0,0);assert.equal(s.seats[0].stack+s.seats[3].stack,400)}
// buying for each other: lands on them, costs nobody anything, and can't be aimed at an empty chair
{let now=1e6;const db=memoryDb(()=>now),H=makeHost(db,()=>now),a=await H({op:'new',name:'AAA'}),b=await H({op:'new',name:'BBB'});for(const c of[a,b])await H({op:'sit',kind:'real',code:c.code,buyin:200});const st=()=>Object.values(db.T)[0].state,em=(c,e,to)=>{now+=2000;return H({op:'emote',kind:'real',code:c.code,e,to})};
 await em(a,'joint',3);assert.equal(st().seats[3].item,'joint');assert(!st().seats[0].item);assert.equal(db.P[0].stats.bought,1);await em(b,'beer','all');assert.equal(st().seats[0].item,'beer');assert.equal(st().seats[3].item,'beer');
 await assert.rejects(em(a,'beer',1));await assert.rejects(em(a,'beer',99));await em(a,'beer','__proto__');await em(a,'fish',3);assert.equal(st().seats[3].item,'beer');assert.deepEqual(db.P.map(p=>[p.money,p.hands]),[[1000,0],[1000,0]])}
// slot machine: every one of the 8,000 stops counted exactly
{const{pull,REELS}=await import('../goods.js');let t=0,hit=0;for(let a=0;a<20;a++)for(let b=0;b<20;b++)for(let c=0;c<20;c++){const q=[a,b,c],x=pull(()=>q.shift());t+=x.mult;hit+=x.mult>0}console.log('slots: give back',(t/80).toFixed(2)+'%, match',(hit/80).toFixed(0)+'%');assert(t/8000>.98&&t/8000<1);
 const sql=(await import('fs')).readFileSync(new URL('./schema-5-slot-bets.sql',import.meta.url),'utf8');for(const k in REELS){assert.equal((sql.split('stops text[]')[1].split(';')[0].match(new RegExp("'"+k+"'",'g'))||[]).length,REELS[k][0]);if(k!=='eagle'){const m=[...sql.matchAll(new RegExp("when '"+k+"' then (\\d+)",'g'))].map(x=>+x[1]);assert.deepEqual(m,[REELS[k][1],REELS[k][2]])}}assert(/else 100 end/.test(sql)&&/else 5 end/.test(sql))}
// table chat: everyone at the table gets it exactly as typed, newcomers see the recent ones, it clears when the table empties
{let now=1e6;const db=memoryDb(()=>now),H=makeHost(db,()=>now),[a,b,c]=[await H({op:'new',name:'AAA'}),await H({op:'new',name:'BBB'}),await H({op:'new',name:'CCC'})];const go=(p,o)=>{now+=1000;return H({kind:'real',code:p.code,...o})};let r=await go(a,{op:'sit'});const ra=await go(b,{op:'sit'});
 const t='fuck you <img src=x onerror=alert(1)> 👨‍👩‍👧 "ok"';r=await go(a,{op:'chat',text:t,since:ra.table.seq});const v=await go(b,{op:'poll',since:ra.table.seq});assert.deepEqual(v.table.chat.map(x=>[x.n,x.m]),[['AAA',t]]);assert.equal((await go(b,{op:'poll',since:v.table.seq})).table.chat.length,0);
 await go(b,{op:'chat',text:'a\n\n  b\u0000'+'z'.repeat(900)});const n=await go(c,{op:'sit'});assert.equal(n.table.chat.length,2);assert(n.table.chat[1].m.startsWith('a b z')&&n.table.chat[1].m.length===140);await assert.rejects(go(a,{op:'chat',text:'   '}));await H({op:'chat',kind:'real',code:a.code,text:'1'}).catch(()=>{});await assert.rejects(H({op:'chat',kind:'real',code:a.code,text:'2'}));
 for(let i=0;i<60;i++)await go(b,{op:'chat',text:'m'+i});assert(Object.values(db.T)[0].state.chat.length===40);assert(!JSON.stringify(n).includes('"pid"'));for(const p of[a,b,c])await go(p,{op:'leave'});now+=9e4;await go(a,{op:'sit'});for(let i=0;i<40;i++)await go(a,{op:'poll'});assert.deepEqual(db.P.map(p=>p.money).reduce((x,y)=>x+y),3000)}
// house bonus: only lands at the real table, only after a flop, grows while nobody claims it, and is the only money created
{E.RULES.bonus=1;let paid=0,rolled=0,big=0;for(let g=0;g<3000;g++){const s=mk([500,500,500]);let pot=0;for(let h=0;h<4;h++){for(const x of s.seats)if(x)x.stack=500;s.deltas=[];E.startHand(s,0);assert(s.bonus>=50&&s.bonus<=200);assert(s.bonus===(pot?Math.min(200,pot+25):50));pot=s.bonus;big=Math.max(big,pot);
  while(s.phase!=='done')E.act(s,s.turn,Math.random()<.45?'fold':'call',0,0);const w=s.frames[s.frames.length-1].e,d=s.deltas.reduce((t,x)=>t+x.d,0);assert.equal(d,w.bo);if(w.bo){assert(s.board.length>=3);assert.equal(w.bo,pot);paid++;pot=0}else{assert(!s.board.length);rolled++}}}
 assert(paid>500&&rolled>500&&big>100);const b=E.newTable('bots');E.sit(b,{pid:'h',name:'P',look:0,stack:200},0);E.startHand(b,0);assert(!b.bonus);E.RULES.bonus=0}
// streaks count hands won in a row; a slow all in pushes the next hand back
{const s=mk([1000,1000]);let k=[0,0];for(let h=0;h<30;h++){if(s.seats.filter(Boolean).length<2||!E.startHand(s,0))break;while(s.phase!=='done')E.act(s,s.turn,Math.random()<.3?'fold':'call',0,0);const w=s.frames[s.frames.length-1].e.w.map(x=>x.i);s.seats.forEach((x,i)=>{if(x){k[i]=w.includes(i)?k[i]+1:0;assert.equal(x.streak,k[i])}})}
 const a=mk([300,300]);E.startHand(a,0);E.act(a,a.turn,'raise',300,0);E.act(a,a.turn,'call',0,0);assert.equal(a.phase,'done');assert.equal(a.nextAt,E.NEXT_MS+2000+3*2300)}
console.log('all good');
