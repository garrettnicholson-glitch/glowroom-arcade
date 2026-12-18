// Things that happen out in the valley: golden clovers to find, a sneaky fox,
// and the round-up timer. Pure game logic, no drawing.
import {dist,move,inYard,inPen} from './core.mjs';
import {dogWaypoint} from './navigation.mjs';

// Open grass the shepherd can always reach (no buildings, fences or creek water).
export const cloverSpots=[[-30,4],[-12,12],[-33,14],[-4,24],[-20,-6],[-8,-8],[-30,-12],[0,8],[2,-4],[-2,16],[12,14],[26,12],[32,-6],[28,-14],[12,-13],[-6,-24],[12,-26],[-22,-33],[-10,-35],[26,-26],[32,-34],[-34,-24],[6,-34],[34,24]];
export const CLOVERS_PER_DAY=5,CLOVER_COINS=8,LUCKY_BONUS=25,FOX_COINS=15;
// Messages for the screen. The app empties this each frame.
export const wildEvents=[];
const say=(kind,text,extra={})=>wildEvents.push({kind,text,...extra});
export function dayRandom(day,salt){const x=Math.sin(day*127.1+salt*311.7)*43758.5453;return x-Math.floor(x)}

export function cloversToday(s){
 if(s.clovers?.day!==s.day){
  const order=cloverSpots.map((_,i)=>i).sort((a,b)=>dayRandom(s.day,a+1)-dayRandom(s.day,b+1));
  s.clovers={day:s.day,spots:order.slice(0,CLOVERS_PER_DAY),found:[]};
 }
 return s.clovers;
}
export const cloversActive=s=>s.sold>0;
export const isLucky=s=>s.luckyDay===s.day;

const freeSheep=s=>s.sheep.filter(a=>!inYard(a)&&!inPen(a));
const foxEdges=[[-38,-8],[37,-22],[-14,32],[36,22],[-36,-30],[14,-37]];
// Foxes hop the creek; everything else still blocks them.
function foxMove(f,dx,dz,s){const tz=f.z+dz;move(f,dx,dz,s,.4);if(tz<-16.2&&tz>-20.8)f.z=tz}
// Walk toward a point, finding a way around fences and buildings.
function foxStep(f,goal,speed,dt,s){const w=dogWaypoint(f,goal,dt,(a,b)=>{const p={x:a.x,z:a.z};foxMove(p,b.x-a.x,b.z-a.z,s);return dist(p,b)<.12});const n=dist(f,w);if(n<.05)return;f.angle=Math.atan2(w.x-f.x,w.z-f.z);foxMove(f,(w.x-f.x)/n*Math.min(n,dt*speed),(w.z-f.z)/n*Math.min(n,dt*speed),s)}
export const foxTime=day=>60+dayRandom(day,9)*200;

function spawnFox(s){
 const flock=freeSheep(s);if(!flock.length)return;
 const cx=flock.reduce((v,a)=>v+a.x,0)/flock.length,cz=flock.reduce((v,a)=>v+a.z,0)/flock.length;
 // Come in from the edge farthest from the shepherd, so there is time to react.
 const [x,z]=[...foxEdges].sort((a,b)=>Math.hypot(b[0]-s.player.x,b[1]-s.player.z)-Math.hypot(a[0]-s.player.x,a[1]-s.player.z))[0];
 s.fox={x,z,mode:'sneak',t:0,nipped:0};
 const side=z<-20?'north, past the creek':z>20?'south':x<0?'west':'east';
 say('fox',`A fox is sneaking toward the flock from the ${side}! Hurry over, or keep Bramble close.`,{x:cx,z:cz});
}
function foxLeaves(s,text){if(!s.fox)return;s.fox.mode='flee';s.fox.t=0;if(text)say('fox-gone',text)}
function scareFox(s,byDog){
 s.coins+=FOX_COINS;s.foxesChased=(s.foxesChased||0)+1;
 foxLeaves(s);
 say('fox-chased',byDog?`Bramble chased the fox away! +${FOX_COINS} coins.`:`You shooed the fox off! +${FOX_COINS} coins.`,{coins:FOX_COINS});
}

export function wildTick(s,dt){
 // Golden clovers
 if(cloversActive(s)){
  const c=cloversToday(s);
  if(!s.cloverIntro){s.cloverIntro=true;say('clover-intro','Golden four-leaf clovers sprout around the valley every day. Find all five for a lucky day of fast-growing wool.')}
  c.spots.forEach((spot,i)=>{
   if(c.found.includes(i))return;
   const [x,z]=cloverSpots[spot];
   if(Math.hypot(s.player.x-x,s.player.z-z)<1.7){
    c.found.push(i);s.coins+=CLOVER_COINS;s.cloversFound=(s.cloversFound||0)+1;
    if(c.found.length===CLOVERS_PER_DAY){s.luckyDay=s.day;s.luckyDays=(s.luckyDays||0)+1;s.coins+=LUCKY_BONUS;
     say('lucky',`All five clovers! A lucky day: wool grows faster until tomorrow. +${CLOVER_COINS+LUCKY_BONUS} coins.`,{coins:CLOVER_COINS+LUCKY_BONUS})}
    else say('clover',`Golden clover ${c.found.length} / ${CLOVERS_PER_DAY} · +${CLOVER_COINS} coins`,{coins:CLOVER_COINS});
   }
  });
 }
 // The fox: from day 2, once each day, in daylight.
 if(!s.fox&&s.day>=2&&s.sold>0&&s.foxDay!==s.day&&s.time>=foxTime(s.day)&&s.time<330){s.foxDay=s.day;spawnFox(s)}
 const f=s.fox;
 if(f){
  f.t+=dt;
  if(f.mode==='flee'){
   const [ex,ez]=[...foxEdges].sort((a,b)=>Math.hypot(a[0]-f.x,a[1]-f.z)-Math.hypot(b[0]-f.x,b[1]-f.z))[0];
   const n=Math.hypot(ex-f.x,ez-f.z);
   if(n<1.5||f.t>12)s.fox=null;else foxStep(f,{x:ex,z:ez},7,dt,s)
   return;
  }
  if(s.time>=345){foxLeaves(s,'Evening is coming. The fox slinks back to its den.');return}
  const d=s.dog;
  if(dist(s.player,f)<3.3){scareFox(s,false);return}
  if(dist(d,f)<2.4){scareFox(s,true);return}
  const flock=freeSheep(s);
  if(!flock.length){foxLeaves(s,'Every sheep is safe behind a fence. The fox gives up and slinks away.');return}
  const prey=[...flock].sort((a,b)=>dist(a,f)-dist(b,f))[0],pd=dist(prey,f);
  if(f.mode==='sneak'&&pd<6){f.mode='chase';f.t=0;say('fox-chase','The fox is in the flock! Run at it to scare it off.')}
  if(f.mode==='chase'&&f.t>30){foxLeaves(s,'The fox trots off, leaving a very muddled flock.');return}
  if(pd<1.15&&f.nipped<2&&!prey.nipT){prey.wool=Math.max(0,prey.wool-35);prey.nipT=4;f.nipped++;say('fox-nip',`The fox nipped a tuft of ${prey.name}'s wool!`)}
  const speed=f.mode==='chase'?3.5:2.6;
  if(pd>.6)foxStep(f,{x:prey.x,z:prey.z},speed,dt,s);
 }
 for(const a of s.sheep)if(a.nipT)a.nipT=Math.max(0,a.nipT-dt);
 // Round-up timer (after the first sale): starts when the shepherd walks up to a
 // shear-ready flock grazing near the collection gate, and ends when every sheep
 // is inside. Taking longer than a minute quietly ends the timer.
 const n=s.sheep.filter(inYard).length,all=s.sheep.length,ready=s.sheep.every(a=>a.wool>=99);
 const r=s.roundup||(s.roundup={armed:false,running:false,elapsed:0});
 if(n>0&&!r.running)r.missed=false;
 if(n===0&&!r.running){r.armed=ready&&!s.fox&&s.sold>0&&!r.missed;r.elapsed=0}
 if(r.armed&&!s.roundupIntro){s.roundupIntro=true;say('roundup-intro','The whole flock is grown! Walk up behind them and herd them into the collection yard quickly for a round-up bonus.')}
 if(r.armed&&!r.running){const cx=s.sheep.reduce((v,a)=>v+a.x,0)/all,cz=s.sheep.reduce((v,a)=>v+a.z,0)/all;
  if(Math.hypot(cx-8,cz)<22&&Math.hypot(s.player.x-cx,s.player.z-cz)<8)r.running=true}
 if(r.running&&r.elapsed>60){r.missed=true;r.armed=r.running=false}
 if(!ready||s.time>=345){r.armed=r.running=false}
 if(r.running){
  r.elapsed=(r.elapsed||0)+dt;
  if(n===all){
   const t=r.elapsed,coins=t<15?30:t<25?20:t<40?10:5,best=s.bestRoundup==null||t<s.bestRoundup;
   if(best)s.bestRoundup=t;
   s.coins+=coins;r.armed=r.running=false;
   say('roundup',`Round-up in ${t.toFixed(1)} seconds${best?' · new best!':''} +${coins} coins.`,{coins,time:t,best});
  }
 }
}
