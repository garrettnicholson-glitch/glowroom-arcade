/* Solar Drift: the runs. The ship flies itself forward; the player slides it around. Each run is built from its song (songs.js).
   saturn-sprint  same course every time, score comes from the clock. The song follows your place on the course.
   asteroid-run   endless, three shields. The course follows the song, section by section.
   shower, junk   short bursts between worlds, started by what you meet out there. The course follows the song. */
'use strict';
const RUNS={
  'saturn-sprint':{name:'Saturn Sprint',blurb:'Race from Earth to Saturn. Rings make you faster, rocks slow you down. Hold on past Jupiter. Same course every time.'},
  'asteroid-run':{name:'Asteroid Run',blurb:'Three shields, and the music keeps building new tunnel. Grab stars to build a multiplier, and skim rocks for bonus points.'},
  shower:{name:'Asteroid shower',burst:true},junk:{name:'Space junk',burst:true}
};
const FIELD=2.7, FAR=150, EYE=5, COURSE=2400;
let run=null;

/* ---- the two kinds of course ----
   A zone is a stretch of tunnel with one mood: calm, build or drop. */
const SPRINT=[['launch',0,420,16],['verse',420,900,16],['build',900,1500,16],['drop',1500,2020,16],['finale',2020,COURSE,12]];   // name, from, to, beats
const isDrop=name=>name==='drop'||name==='finale';
const sprintPath=z=>[1.75*Math.sin(z*.0125)+.5*Math.sin(z*.031+1),1.5*Math.sin(z*.0098+2)+.55*Math.sin(z*.027)];
// The way through: rocks are never put on it, stars and rings always are.
function wayAt(step){
  const t=step*run.step,q=run.wander;
  return [1.45*Math.sin(t*.64+q)+.55*Math.sin(t*1.42+q*2),1.25*Math.sin(t*.53+q*3)+.6*Math.sin(t*1.26+1)];
}
const dailyRun=()=>window.GlowScores&&GlowScores.daily?GlowScores.daily('solar-drift'):null;
function startRun(kind,daily=null){
  if(dialog.open){closingForAction=true;dialog.close();}
  const track=TRACKS[kind],step=60/track.bpm/4,lead=track.count*3;
  let seed=kind==='saturn-sprint'?20461:daily?daily.seed:Math.floor(Math.random()*1e9);
  run={kind,daily,reseed(n){seed=(daily.seed^Math.imul(n+1,2654435761))>>>0;},step,lead,pos:-lead,rate:1,stamp:performance.now(),heard:-lead-1,t:-lead*step,z:-lead*step*10,speed:30,x:0,y:0,tx:0,ty:0,
    shields:3,hits:0,safe:0,stars:0,streak:0,gates:0,near:0,points:0,things:[],zones:[],ride:[],lights:[],hills:[0],row:4,over:0,paused:false,
    shake:0,flash:0,boom:0,thump:0,low:0,full:kind==='saturn-sprint'?0:1,sparks:[],pops:[],lean:0,count:4,level:0,wander:0,frameTime:16,
    rand(){seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;}};
  run.wander=kind==='saturn-sprint'?0:run.rand()*tau;
  run.best=ship.best[kind]||0;
  if(kind==='saturn-sprint'){run.ghost=loadGhost();run.trace=[];run.traceAt=-1;run.ghostAt=0;}
  if(kind==='saturn-sprint')buildSprint();
  else if(kind==='shower'){addRide('build',3,36,44);addRide('drop',6,44,54);}
  else if(kind==='junk'){addRide('build',2,36,40);addRide('drop',5,40,50);}
  else addCycle();
  if(RUNS[kind].burst)run.length=run.ride.at(-1).end;
  enterMode('run');
  const mine=run;if(window.GlowScores&&GlowScores.chase&&kind!=='saturn-sprint')GlowScores.chase({game:'solar-drift',mode:daily?daily.mode:kind,score:()=>run===mine&&!run.over?Math.max(0,runScore()):null});
}
/* Saturn Sprint is the same course every time, so your fastest finish comes back as a ghost ship to race.
   It lives in its own spot in storage, so the main save never changes shape. */
const GHOST_KEY='solar-drift-ghost-v1';
function loadGhost(){
  try{const g=JSON.parse(localStorage.getItem(GHOST_KEY));return g&&g.t>0&&Array.isArray(g.p)&&g.p.length>1?g:null;}catch{return null;}
}
function saveGhost(){
  try{localStorage.setItem(GHOST_KEY,JSON.stringify({t:+run.t.toFixed(2),p:run.trace}));}catch{}
}
// Where the ghost was at this moment of its run: [z, x, y], or null once it has finished.
function ghostAt(t){
  const p=run.ghost.p;
  if(t>=p.at(-1)[0])return null;
  let i=Math.min(run.ghostAt,p.length-2);while(i>0&&p[i][0]>t)i--;while(i<p.length-2&&p[i+1][0]<=t)i++;run.ghostAt=i;
  const a=p[i],b=p[i+1],k=clamp((t-a[0])/Math.max(.001,b[0]-a[0]),0,1);
  return [a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,a[3]+(b[3]-a[3])*k];
}
// How far ahead (minus) or behind (plus) you are, in seconds, at this spot on the course.
function ghostGap(){
  const p=run.ghost.p,z=run.z;if(z<=p[0][1])return 0;
  let lo=0,hi=p.length-1;if(z>=p[hi][1])return run.t-run.ghost.t;
  while(hi-lo>1){const m=(lo+hi)>>1;if(p[m][1]<z)lo=m;else hi=m;}
  const a=p[lo],b=p[hi],k=(z-a[1])/Math.max(.001,b[1]-a[1]);
  return run.t-(a[0]+(b[0]-a[0])*k);
}
const gapText=g=>(g<0?'−':'+')+Math.abs(g).toFixed(1)+' s';
function runScore(){
  if(run.kind==='saturn-sprint')return Math.round((run.finished?Math.max(0,90-run.t)*250:0)+run.gates*100+run.stars*25);
  return Math.round(Math.max(0,run.z)+run.points);
}

/* Song first (Asteroid Run and the bursts): every section sets a speed, so every beat has a place in the tunnel. */
function addRide(name,bars,from,to,level=0){
  const last=run.ride.at(-1),step0=last?last.end:0,z0=last?last.z1:0,steps=bars*16;
  // Ease into the new speed (a drop snaps to it in half a bar), then hold or keep building.
  const ease=name==='build'?steps:name==='drop'?8:16,parts=[[step0,ease,from,to]];if(ease<steps)parts.push([step0+ease,steps-ease,to,to]);
  let z=z0;const legs=parts.map(([a,n,v0,v1])=>{const leg={a,n,v0,v1,z};z+=(v0+v1)/2*n*run.step;return leg;});
  run.ride.push({name,bars,step0,end:step0+steps,z0,z1:z,legs,level});
  run.zones.push({name,z0,z1:z,level});
}
function addCycle(){
  const L=run.ride.length/3,calm=Math.min(62,30+4*L),top=Math.min(92,48+6*L),before=run.ride.at(-1)?.legs.at(-1).v1||30;
  addRide('calm',L?6:4,before,calm,L);addRide('build',4,calm,calm+8,L);addRide('drop',12,calm+8,top,L);
}
const rideAt=step=>run.ride.findLast(r=>step>=r.step0)||run.ride[0];
function rideZ(step){
  if(step<0)return step*run.step*10;
  const r=rideAt(step),leg=r.legs.findLast(l=>step>=l.a)||r.legs[0],n=Math.min(step-leg.a,leg.n),t=n*run.step;
  return leg.z+leg.v0*t+(leg.v1-leg.v0)*t*(n/leg.n)/2+Math.max(0,step-leg.a-leg.n)*run.step*leg.v1;
}
function rideSpeed(step){
  if(step<0)return 10;
  const r=rideAt(step),leg=r.legs.findLast(l=>step>=l.a)||r.legs[0];return leg.v0+(leg.v1-leg.v0)*Math.min(1,(step-leg.a)/leg.n);
}

/* Place first (Saturn Sprint): the song has a fixed spot for each section, and bends its tempo a hair so the beat lands there. */
function buildSprint(){
  const r=run.rand;
  run.marks=[{name:'launch',step0:0}];run.next=1;run.pending=null;
  for(const [name,z0,z1,beats] of SPRINT){
    run.zones.push({name,z0,z1,level:0});
    const gap=(z1-z0)/beats;
    for(let i=0;i<beats*2;i++){
      const half=i%2,beat=i>>1,z=z0+gap*i/2,left=beats-beat;
      run.lights.push({z,strong:!half&&beat%4===0});
      if(name==='launch'&&beat<3)continue;
      const quiet=left<=(name==='build'||name==='finale'?2:1)&&name!=='launch'||isDrop(name)&&beat<1;   // a clear run into every change, and out of the dive
      const ring=!half&&beat%2===(name==='launch'?1:0)&&!quiet;
      if(ring){const [x,y]=sprintPath(z);run.things.push({type:'gate',x,y,z,r:1.1,at:0});}
      else if(!quiet&&(name==='build'||!half&&beat%2===1||name==='finale')){const [x,y]=sprintPath(z);run.things.push({type:'star',x,y,z,r:.3,at:0});}
      if(quiet)continue;
      const count={launch:1,verse:half?2:1,build:2,drop:half?4:3,finale:half?3:2}[name];
      for(let k=0;k<count;k++)putRock(z,0,sprintPath(z),.36+r()*.46,isDrop(name)?.62:.8);
    }
  }
  run.lights.push({z:COURSE,strong:true});
  run.things.sort((a,b)=>a.z-b.z);
}
// One rock at this spot on the beat, if there is room for it beside the way through.
function putRock(z,at,[wx,wy],size,room,aim=null,sway=0){
  const r=run.rand;
  for(let tries=0;tries<7;tries++){
    const a=r()*tau,d=Math.sqrt(r())*(FIELD+.5),x=aim&&!tries?aim[0]:Math.cos(a)*d,y=aim&&!tries?aim[1]:Math.sin(a)*d;
    if(Math.hypot(x-wx,y-wy)<size+.2+room)continue;
    const b=r()*tau;
    run.things.push({type:'rock',x,y,z,at,r:size,sx:Math.cos(b)*sway,sy:Math.sin(b)*sway,look:Math.floor(r()*5),spin:(r()-.5)*2.4,turn:r()*tau});return;
  }
}
// Lay the next half-beat of tunnel. Only ever called about two seconds ahead.
function addRow(){
  const p=run.row;run.row+=2;
  if(run.daily)run.reseed(p);   // each row has its own dice, so the way you fly never changes what everyone else meets
  const S=rideAt(p),s=p-S.step0,bar=Math.floor(s/16),b=s%16,z=rideZ(p),beat=b%4===0,L=S.level,r=run.rand,list=run.things;
  if(beat||S.name!=='calm')run.lights.push({z,strong:b===0});
  const way=wayAt(p),star=()=>list.push({type:'star',x:way[0],y:way[1],z,at:p,r:.3});
  if(run.kind==='junk'){star();if(S.name==='drop'&&beat){const [x,y]=wayAt(p+9);if(Math.hypot(x-way[0],y-way[1])>.8)list.push({type:'star',x,y,z,at:p,r:.3});}return;}
  const shower=run.kind==='shower',edge=S.name==='build'&&S.end-p<=4||S.name==='drop'&&s<6;   // breathing space around the flash
  if(S.name==='calm'){
    if(beat&&bar%2===1)star();
    if(bar===2&&b===8&&!shower)list.push({type:'shield',x:way[0]*.8,y:way[1]*.8,z,at:p,r:.36});
    if(beat&&p>24)for(let i=0;i<(L?2:1);i++)putRock(z,p,way,.38+r()*.4,1);
    return;
  }
  if(S.name==='build'){
    if(!shower)star();
    if(!edge&&beat)for(let i=0;i<2+Math.min(3,L*.6);i++)putRock(z,p,way,.36+r()*.42,.75);
    return;
  }
  if(!shower&&bar%2===1&&beat)star();
  if(edge)return;
  const room=Math.max(.42,.68-.05*L),count=shower?(beat?4:2):beat?Math.min(7,3+L*.9):Math.min(5,1+L*.6);
  for(let i=0;i<Math.floor(count);i++)putRock(z,p,way,.36+r()*(.42+Math.min(.22,L*.04)),room,beat&&!i?(run.daily?[way[0]*.4,way[1]*.4]:[run.tx,run.ty]):null,L>0&&r()<.35?.7+L*.15:0);
}

/* ---- where the song is ---- */
function sectionAt(step){
  if(step<0){const s=step+run.lead;return {name:'count',s,b:((s%16)+16)%16,bar:Math.floor(s/16),u:0,level:0,bars:1};}
  let name,s,u,bars=8,level=0;
  if(run.kind==='saturn-sprint'){
    const coming=run.pending&&step>=run.pending.step,mark=coming?run.pending:run.marks.findLast(m=>step>=m.step0)||run.marks[0],zone=run.zones.find(z=>z.name===mark.name);
    name=mark.name;s=step-(coming?mark.step:mark.step0);u=zone&&!coming?clamp((run.z-zone.z0)/(zone.z1-zone.z0),0,1):0;
  }else{
    const r=rideAt(step);
    if(step>=r.end){name='finish';s=step-r.end;u=0;}else{name=r.name;s=step-r.step0;u=s/(r.end-r.step0);bars=r.bars;level=r.level;}
  }
  return {name,s,b:s%16,bar:Math.floor(s/16),u,level,bars};
}
// Seconds until the ship has covered this distance, if nothing else happens on the way.
const sprintPace=z=>{const zone=run.zones.find(q=>z<q.z1)||run.zones.at(-1);return isDrop(zone.name)?54:zone.name==='build'?44:38;};
function sprintSpeed(v,z,dt){const base=sprintPace(z);return v+(v<base?Math.min(base-v,dt*(base>50?30:13)):-dt*(v-base)*.16);}
function timeTo(distance){
  let v=run.speed,z=run.z,t=0;const end=run.z+distance;
  while(z<end&&t<12){const dt=Math.min(.05,(end-z)/v+1e-4);v=sprintSpeed(v,z,dt);z+=v*dt;t+=dt;}
  return t;
}
// Keep the music in step with the place: nudge the tempo by a few percent so the beat and the spot arrive together.
function steerSong(dt){
  const steps=seconds=>seconds/run.step,best=(want,grid,from=0)=>Math.round((run.pos+want-from)/grid)*grid+from;
  const zone=SPRINT[run.next],spot=run.next<=SPRINT.length?(zone?zone[1]:COURSE):null;
  let ratio=1;
  const reach=spot===null?99:timeTo(spot-run.z);
  if(spot!==null&&reach<4.4){
    const want=steps(reach),from=run.marks.at(-1).step0,fits=n=>n>run.pos&&Math.abs((n-run.pos)/want-1);
    let goal=run.pending?.step;
    const committed=Conductor.stage?Conductor.next:Math.floor(run.pos)+1;
    if(goal===undefined||fits(goal)>.075&&goal>committed&&reach>.35){
      const half=best(want,8,from),beat=best(want,4,from),off=best(want,2,from);
      goal=half>run.pos&&Math.abs((half-run.pos)/want-1)<.06?half:beat>run.pos&&(reach>1||Math.abs((beat-run.pos)/want-1)<.09)?beat:Math.max(committed,off);
    }
    run.pending={name:zone?zone[0]:'finish',step:goal};
    ratio=(goal-run.pos)/Math.max(.3,want);
  }else{
    run.pending=null;
    const gate=run.things.find(o=>o.type==='gate'&&!o.done&&o.z>run.z+4);   // rings land on the beat too
    if(gate){const want=steps(timeTo(gate.z-run.z)),eighth=best(want,2)-run.pos;ratio=(Math.abs(eighth/want-1)<.07?eighth:best(want,1)-run.pos)/want;}
  }
  run.rate+=(clamp(ratio,.91,1.09)-run.rate)*Math.min(1,dt*7);
}
function drop(){run.boom=1;run.shake=Math.max(run.shake,.75);run.thump=1.3;}

function pop(text,color='#ffe6a3'){run.pops.push({text,color,born:run.t,x:run.x,y:run.y});}
// Lights and sparks read the same notes the speakers do.
function feelSong(){
  while(run.heard<Math.floor(run.pos)){
    run.heard++;
    for(const [voice,,a,b,v] of songNotes(run.heard)){
      if(voice==='kick')run.thump=Math.max(run.thump,Math.min(1,a));
      else if(voice==='snare'&&a>.5)run.thump=Math.max(run.thump,.55);
      else if(LOW.has(voice))run.low=1;
      else if(HIGH.has(voice)&&run.sparks.length<(ship.reduced?0:run.frameTime>24?16:46)){
        const turn=((typeof a==='number'?a:0)*.7+run.heard*.9)%tau;
        for(let i=0;i<(voice==='arp'?1:3);i++)run.sparks.push({a:turn+i*.16,d:4.6+Math.random()*1.4,z:run.z+26+Math.random()*34,born:run.t,life:.35+Math.random()*.35});
      }
    }
    const S=sectionAt(run.heard);
    if(run.kind!=='saturn-sprint'&&S.name==='drop'&&S.s===0)drop();
  }
}
function runStep(dt){
  if(run.paused)return;
  const sprint=run.kind==='saturn-sprint',burst=RUNS[run.kind].burst;
  if(sprint&&run.pos>=0&&!run.over)steerSong(dt);else run.rate=1;
  const was=run.pos;run.pos+=dt*run.rate/run.step;
  if(was<0&&run.pos>=0&&sprint){run.z=0;run.t=0;run.speed=36;}
  else run.t=sprint&&was>=0?run.t+dt:run.pos*run.step;
  if(run.pos<0){const n=Math.ceil(-run.pos/TRACKS[run.kind].count);if(n!==run.count){run.count=n;sound('tick');}}
  else if(run.count){run.count=0;sound('go');}
  const left=inputs.has('ArrowLeft')||inputs.has('KeyA'),right=inputs.has('ArrowRight')||inputs.has('KeyD');
  const up=inputs.has('ArrowUp')||inputs.has('KeyW'),down=inputs.has('ArrowDown')||inputs.has('KeyS');
  run.tx+=(right-left)*dt*6.5;run.ty+=(up-down)*dt*6.5;
  const reach=Math.hypot(run.tx,run.ty);if(reach>FIELD){run.tx*=FIELD/reach;run.ty*=FIELD/reach;}
  const before=run.x,ease=1-Math.exp(-13*dt);
  run.x+=(run.tx-run.x)*ease;run.y+=(run.ty-run.y)*ease;
  run.lean+=(clamp((run.x-before)/dt*.10,-.55,.55)-run.lean)*Math.min(1,dt*9);
  run.shake=Math.max(0,run.shake-dt*2.2);run.flash=Math.max(0,run.flash-dt*2.4);run.boom=Math.max(0,run.boom-dt*1.9);run.safe=Math.max(0,run.safe-dt);
  run.thump*=Math.exp(-dt*8);run.low*=Math.exp(-dt*5);
  run.sparks=run.sparks.filter(q=>run.t-q.born<q.life);
  run.full+=(clamp((run.speed-30)/(sprint?42:55),0,1)-run.full)*Math.min(1,dt*3);
  feelSong();
  if(run.over){
    run.over+=dt;run.speed*=Math.exp(-dt*(run.finished?.5:1.6));run.z+=run.speed*dt;
    if(run.over>1.5&&!run.shown){run.shown=true;applyMusic();if(!burst)showResults();else if(run.finishBurst)run.finishBurst({hits:run.hits,stars:run.stars});else enterMode('flight');}
    return;
  }
  if(run.pos<0){run.z=run.pos*run.step*10;run.speed=10;}
  else if(sprint){
    const zone=run.next<=SPRINT.length?SPRINT[run.next]:null;
    run.speed=sprintSpeed(run.speed,run.z,dt);run.z+=run.speed*dt;
    if(run.t-run.traceAt>=.1){run.traceAt=run.t;run.trace.push([+run.t.toFixed(2),+run.z.toFixed(1),+run.x.toFixed(2),+run.y.toFixed(2)]);}
    if(zone&&run.z>=zone[1]){
      // Crossing into a section. If the beat is not quite there yet, take the very next sixteenth.
      const now=Conductor.stage?Conductor.next:Math.ceil(run.pos),step=run.pending&&run.pending.step<=run.pos+1.2?run.pending.step:Math.max(Math.ceil(run.pos),now);
      run.marks.push({name:zone[0],step0:step});run.pending=null;run.next++;
      if(zone[0]==='drop'){run.speed=Math.min(80,Math.max(run.speed+14,60));run.dropAt=[run.pos,step];drop();}
    }
  }else{
    run.speed=rideSpeed(run.pos);run.z=rideZ(run.pos);run.level=rideAt(run.pos).level;
    if(!burst&&run.ride.at(-1).z0<run.z+FAR+40)addCycle();
    const lastRow=run.length||Infinity;
    let added=false;while(run.row<lastRow&&rideZ(run.row)<run.z+FAR){addRow();added=true;}
    if(added)run.things.sort((a,b)=>a.z-b.z);
  }
  for(const o of run.things){
    if(o.z>run.z)break;
    if(o.done)continue;
    o.done=true;
    const gap=Math.hypot(o.x-run.x,o.y-run.y);
    if(o.type==='gate'){
      if(gap<o.r+.15){o.hit=true;run.gates++;run.speed=Math.min(80,run.speed+12);pop('+100 BOOST','#9ff7ee');sound('gate',run.gates);}
      else sound('miss');
    }else if(o.type==='star'){
      if(gap<.72){
        o.hit=true;run.stars++;run.streak++;
        const times=Math.min(5,1+Math.floor(run.streak/5));
        if(!sprint){run.points+=50*times;if(!burst&&run.streak%5===0&&run.streak<=20)pop('×'+times);}
        sound('star',run.streak);
      }
    }else if(o.type==='shield'){
      if(gap<.8){o.hit=true;if(run.shields<3){run.shields++;pop('SHIELD +1','#a9ffb4');}else{run.points+=500;pop('+500','#a9ffb4');}sound('shield');}
    }else if(gap<o.r+.20){
      if(run.safe)continue;
      run.safe=1.4;run.streak=0;run.shake=1;run.flash=1;sound('hit');
      if(!sprint&&!burst&&!run.bumped&&run.t<20){run.bumped=true;run.safe=2;pop('FREE BUMP','#a9ffb4');continue;}   // the first knock is on the house while you find your feet
      if(sprint){run.speed=13;pop('HIT','#ff9d8a');}
      else if(burst){run.hits++;pop('DENT','#ff9d8a');}
      else if(--run.shields<=0){run.over=.001;run.dying=true;Conductor.die();sound('over');return;}
      else pop(run.shields===1?'LAST SHIELD':'HIT','#ff9d8a');
    }else if(gap<o.r+.58&&!run.safe){
      run.near++;if(!sprint&&!burst){run.points+=75;pop('CLOSE +75','#d9c2ff');}sound('near');
    }
  }
  if(!sprint&&!burst&&run.best>0&&!run.beaten&&runScore()>run.best){run.beaten=true;pop('NEW BEST!','#ffe27a');sound('shield');}
  run.things=run.things.filter(o=>o.z>run.z-EYE+.5&&!(o.hit&&o.type!=='gate'));
  while(run.lights.length&&run.lights[0].z<run.z-EYE+1)run.lights.shift();
  if(sprint&&run.z>=COURSE||burst&&run.pos>=run.length){
    run.finished=true;run.over=.001;sound('finish');
    if(sprint){
      run.trace.push([+run.t.toFixed(2),COURSE,+run.x.toFixed(2),+run.y.toFixed(2)]);
      run.ghostBeat=run.ghost?run.ghost.t-run.t:null;
      if(!run.ghost||run.t<run.ghost.t)saveGhost();
      const step=run.pending&&run.pending.step<=run.pos+1.2?run.pending.step:Math.max(Math.ceil(run.pos),Conductor.stage?Conductor.next:0);run.marks.push({name:'finish',step0:step});run.pending=null;run.endAt=[run.pos,step];}
  }
}

/* ---- the shape of the tunnel ---- */
const zoneAt=z=>run.zones.find(q=>z<q.z1)||run.zones.at(-1);
// How steep it is here: a gentle climb, then a dive off the edge at every drop.
function slopeAt(z){
  const q=zoneAt(z);if(z<0||z>q.z1)return 0;
  const into=z-q.z0,u=into/(q.z1-q.z0);
  if(q.name==='drop')return into<120?-.85*Math.sin(Math.PI*into/120)**.8:.10*Math.sin((into-120)*.021);
  if(q.name==='finale')return .12*Math.sin(into*.02);
  return q.name==='build'?.10+.16*u:.09+.05*Math.sin(z*.018);
}
function hillAt(z){
  if(z<=0)return 0;
  const h=run.hills,i=z/5,k=Math.floor(i);while(h.length<k+3)h.push(h.at(-1)+slopeAt((h.length-.5)*5)*5);
  return h[k]+(h[k+1]-h[k])*(i-k);
}
function radiusAt(z){
  const q=zoneAt(z),into=z-q.z0,u=clamp(into/(q.z1-q.z0),0,1);
  if(q.name==='build')return 8.4-3.3*u*u;
  if(isDrop(q.name))return q.name==='drop'?5.1+1.9*Math.min(1,into/90):7;
  return 7+1.4*Math.min(1,Math.max(0,into)/60);
}
// Rocks are drawn once into small pictures, then stamped.
let rockArt=null;
function rocks(){
  if(rockArt)return rockArt;
  let s=77;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  rockArt=Array.from({length:5},(_,k)=>{
    const c=document.createElement('canvas');c.width=c.height=192;
    const p=c.getContext('2d');p.translate(96,96);
    const n=13,edge=Array.from({length:n},(_,i)=>{const a=i/n*tau,d=72+r()*20;return [Math.cos(a)*d,Math.sin(a)*d];});
    p.beginPath();
    for(let i=0;i<=n;i++){const a=edge[i%n],b=edge[(i+1)%n];const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;i?p.quadraticCurveTo(a[0],a[1],mx,my):p.moveTo(mx,my);}
    p.closePath();
    const body=p.createRadialGradient(-34,-40,6,4,6,112);
    body.addColorStop(0,['#d9c8b4','#c7c1cf','#d6b99f','#bfc6d1','#d2c3bd'][k]);body.addColorStop(.45,['#8a7867','#77708a','#8d6a54','#6b7688','#82706d'][k]);body.addColorStop(1,'#1d1730');
    p.fillStyle=body;p.fill();p.save();p.clip();
    for(let i=0;i<9;i++){
      const a=r()*tau,d=r()*70,x=Math.cos(a)*d,y=Math.sin(a)*d,q=6+r()*17;
      p.fillStyle='#150f2266';p.beginPath();p.ellipse(x,y,q,q*.8,a,0,tau);p.fill();
      p.strokeStyle='#ffffff2e';p.lineWidth=2.5;p.beginPath();p.arc(x+1.5,y+1.5,q*.92,.1,1.9);p.stroke();
    }
    p.restore();p.strokeStyle='#b9a2ff70';p.lineWidth=2.5;p.stroke();
    return c;
  });
  return rockArt;
}
const FLYBYS={
  'saturn-sprint':[['moon',150,-9,3,4],['mars',620,12,-4,8],['ceres',1050,-9,4,3],['jupiter',1535,-31,12,23]],
  'asteroid-run':[['mars',500,15,5,9],['venus',1150,-17,-6,10],['neptune',1900,26,9,17],['titan',2600,-15,6,8],['jupiter',3500,40,-10,28],['pluto',4300,-13,-5,6],['uranus',5200,28,8,18]]
};
/* Each track has two looks, and flips to the second at the drop. hue and swing colour the light, sky runs top to bottom. */
const THEMES={
  'saturn-sprint':{sides:8,turn:Math.PI/8,twist:0,calm:{hue:190,swing:34,sky:['#050824','#161a5c','#3c1466','#0a0a26']},drop:{hue:322,swing:40,sky:['#1c0430','#7a1260','#d8434f','#2c0734']}},
  'asteroid-run':{sides:6,turn:0,twist:.0065,calm:{hue:152,swing:26,sky:['#020c12','#06303a','#0a1f3a','#020910']},drop:{hue:276,swing:46,sky:['#0c0324','#3a0e78','#101a66','#07021a']}},
  shower:{sides:4,turn:Math.PI/4,twist:.011,calm:{hue:14,swing:14,sky:['#120404','#451008','#230a10','#0c0303']},drop:{hue:42,swing:22,sky:['#240503','#8e1a08','#4a0a14','#140302']}},
  junk:{sides:26,turn:0,twist:.004,calm:{hue:52,swing:40,sky:['#0b1440','#3a2f8c','#8a3a8c','#14143c']},drop:{hue:328,swing:80,sky:['#10204a','#128a8c','#5a3cb0','#0e1a40']}}
};
const runPictures=new Map();
// Soft glows and sky washes are painted once, then stamped, which is much cheaper than drawing them every frame.
function picture(key,w,h,paint){
  if(!runPictures.has(key)){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));runPictures.set(key,c);}
  return runPictures.get(key);
}
const glowOf=hue=>picture('glow'+Math.round(hue),96,96,p=>{const g=p.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'hsla('+hue+',100%,74%,.95)');g.addColorStop(.35,'hsla('+hue+',100%,60%,.38)');g.addColorStop(1,'hsla('+hue+',100%,50%,0)');p.fillStyle=g;p.fillRect(0,0,96,96);});
const washOf=(kind,look)=>picture('sky'+kind+look,2,256,p=>{const g=p.createLinearGradient(0,0,0,256);THEMES[kind][look].sky.forEach((c,i)=>g.addColorStop(i/3,c));p.fillStyle=g;p.fillRect(0,0,2,256);});
const gemOf=type=>picture('gem'+type,128,128,p=>{
  const [light,deep]=type==='star'?['#fff6cf','#ffc65c']:['#eafff0','#6ef09a'];p.translate(64,64);
  const g=p.createRadialGradient(0,0,0,0,0,62);g.addColorStop(0,deep+'cc');g.addColorStop(1,deep+'00');p.fillStyle=g;p.fillRect(-64,-64,128,128);p.fillStyle=light;p.beginPath();
  if(type==='star')for(let k=0;k<8;k++){const a=k*Math.PI/4,d=k%2?11:31;p.lineTo(Math.sin(a)*d,-Math.cos(a)*d);}else{p.rect(-9,-31,18,62);p.rect(-31,-9,62,18);}
  p.fill();
});
const streaks=Array.from({length:56},(_,i)=>{const a=i*2.39996,d=3.3+(i*.618%1)*6;return [Math.cos(a)*d,Math.sin(a)*d,(i*37.7)%FAR];});

function runFrame(time){
  const sprint=run.kind==='saturn-sprint',burst=RUNS[run.kind].burst,calm=ship.reduced,theme=THEMES[run.kind];
  if(run.drawn&&!run.paused)run.frameTime+=(clamp(time-run.drawn,4,80)-run.frameTime)*.04;run.drawn=time;
  const light=run.frameTime>24;   // a struggling phone gets fewer glow layers
  const flipped=run.z>0&&isDrop(zoneAt(run.z).name),look=flipped?theme.drop:theme.calm,thump=calm?run.thump*.25:run.thump,low=calm?run.low*.2:run.low;
  const size=Math.min(width,height),f=size*1.02*(calm?1:1-.10*run.full-.05*run.boom),cx=width/2,cy=height*(height>width?.46:.43);
  const jolt=calm?0:run.shake*run.shake*9;
  const camX=run.x*.5,camY=run.y*.5+.85; // a little above the ship, so it never hides what is dead ahead
  // The road ahead rises, falls and leans. The ship itself is always at the same spot, so steering never changes.
  const z0=Math.max(0,run.z),here=calm?0:hillAt(z0),pitch=calm?0:(hillAt(z0+28)-hillAt(Math.max(0,z0-14)))/(42-Math.max(0,14-z0)),curve=calm?0:.0011*Math.sin(run.z*.0034);
  const steep=height>width?.9:.6,bend=rz=>{const r=clamp(rz,0,FAR);return calm?[0,0]:[curve*r*r,(hillAt(z0+r)-here-pitch*r)*steep];};
  const at=(x,y,rz)=>{const s=f/(rz+EYE),[bx,by]=bend(rz);return [cx+(x+bx-camX)*s,cy-(y+by-camY)*s,s];};
  ctx.save();ctx.translate(Math.sin(time*.09)*jolt,Math.cos(time*.11)*jolt);
  sky(.5+run.z*.00035+camX*.03,.1+camY*.03-pitch*.35,calm?0:Math.sin(time*.00017)*.12-run.lean*.12,washOf(run.kind,flipped?'drop':'calm'));
  const [vx,vy]=at(0,0,FAR);
  ctx.globalCompositeOperation='lighter';
  const core=size*(.46+.16*low+.10*thump+.5*(calm?0:run.boom));ctx.globalAlpha=.34+.22*low;ctx.drawImage(glowOf(look.hue),vx-core,vy-core,core*2,core*2);ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-over';
  ringDetail=4;
  if(sprint){
    const p=clamp(run.z/COURSE,0,1),r=size*(.022+.30*p**3.2);
    drawGlobe(ctx,bodies.saturn,vx,vy-height*.05,r,.4,.2,detail(r,400),.3,[-.5,.4,.75]);
  }
  for(const [key,z,x,y,r] of FLYBYS[run.kind]||[]){
    const rz=z-run.z;if(rz<2||rz>FAR*3)continue;
    const [px,py,s]=at(x,y,rz);
    if(px+r*s<-40||px-r*s>width+40)continue;
    ctx.globalAlpha=clamp((FAR*3-rz)/90,0,1);drawGlobe(ctx,bodies[key],px,py,Math.min(r*s,height*1.2),.6,.15,192,.3,[-.5,.4,.75]);ctx.globalAlpha=1;
  }
  ringDetail=1;
  // The tunnel: a ring of light for every beat, joined by rails, breathing with the bass.
  ctx.globalCompositeOperation='lighter';ctx.lineJoin='round';
  const sides=theme.sides,rails=sides<=8?Array.from({length:sides},()=>[]):null;
  for(let i=run.lights.length-1;i>=0;i--){
    const ring=run.lights[i],rz=ring.z-run.z;if(rz>FAR||rz<1.2-EYE)continue;
    const fade=clamp(1-rz/FAR,0,1)*clamp((rz+EYE)/7,0,1),hue=look.hue+look.swing*Math.sin(ring.z*.017+run.pos*.02);
    const R=radiusAt(ring.z)*(1+.05*low*(ring.strong?1.5:1)),turn=theme.turn+(calm?0:theme.twist*ring.z),points=[];
    for(let k=0;k<sides;k++){
      const a=k/sides*tau+turn,d=sides>8?R+(calm?0:.55*Math.sin(a*5+ring.z*.05+run.pos*.16)):R;points.push(at(Math.cos(a)*d,Math.sin(a)*d,rz));
    }
    ctx.beginPath();points.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    const s=f/(rz+EYE),glow=fade*((ring.strong?.62:.34)+.5*thump+.22*low);
    if(!light){ctx.strokeStyle='hsla('+hue+',100%,58%,'+glow*.30+')';ctx.lineWidth=clamp(s*(.30+.16*thump),3,34);ctx.stroke();}
    ctx.strokeStyle='hsla('+hue+',100%,'+(70+14*thump)+'%,'+Math.min(1,glow)+')';ctx.lineWidth=clamp(s*(ring.strong?.10:.055),1,11);ctx.stroke();
    rails?.forEach((rail,k)=>rail.push(points[k]));
  }
  if(rails){
    ctx.strokeStyle='hsla('+(look.hue+look.swing*.6)+',100%,66%,'+(.17+.22*low)+')';ctx.lineWidth=1.3;ctx.beginPath();
    for(const rail of rails)rail.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.stroke();
  }
  ctx.strokeStyle='hsl('+(look.hue+20)+',90%,84%)';ctx.lineWidth=1.3;
  const tail=calm?.5:clamp(run.speed*.075,.8,6);
  ctx.globalAlpha=.40;ctx.beginPath();
  for(let i=0;i<streaks.length;i+=light?2:1){
    const [x,y,z]=streaks[i],rz=((z-run.z)%FAR+FAR)%FAR-EYE+1,a=at(x,y,rz),b=at(x,y,rz+tail);ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
  }
  ctx.stroke();ctx.globalAlpha=1;
  // Sparks jump off the walls on the high notes.
  if(run.sparks.length){
    ctx.strokeStyle='hsl('+(look.hue+60)+',100%,82%)';ctx.lineWidth=2.2;
    for(const q of run.sparks){
      const k=(run.t-q.born)/q.life,rz=q.z-run.z;if(rz<1)continue;
      const d=q.d+k*1.6,a=at(Math.cos(q.a)*d,Math.sin(q.a)*d,rz),b=at(Math.cos(q.a)*(d-.7*(1-k)),Math.sin(q.a)*(d-.7*(1-k)),rz+1.5);
      ctx.globalAlpha=1-k;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }
  ctx.globalCompositeOperation='source-over';
  let shipDrawn=false;
  const drawShip=()=>{
    shipDrawn=true;
    if(run.over&&!run.finished&&run.over>.05){
      const t=run.over;ctx.globalCompositeOperation='lighter';
      const [x,y]=at(run.x,run.y,0),r=40+t*150,g=ctx.createRadialGradient(x,y,0,x,y,r);
      const a=Math.max(0,1-t/1.2);g.addColorStop(0,'rgba(255,236,190,'+a+')');g.addColorStop(.35,'rgba(255,140,110,'+a*.6+')');g.addColorStop(1,'rgba(160,90,255,0)');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.globalCompositeOperation='source-over';return;
    }
    if(run.safe&&Math.floor(time/90)%2&&!calm)return;
    const [x,y,s]=at(run.x,run.y,0);
    frameShip(time,{x,y,size:s*.62,tilt:run.lean,power:clamp(run.speed/70,.35,1)+.25*low});
  };
  // Your fastest Saturn Sprint, flying the course again beside you.
  const g=sprint&&run.ghost&&run.pos>=0?ghostAt(run.t):null,ghost=g&&g[0]-run.z<FAR&&g[0]-run.z>1.2-EYE?{rz:g[0]-run.z,x:g[1],y:g[2]}:null;
  const drawGhost=()=>{
    ghost.drawn=true;const [x,y,s]=at(ghost.x,ghost.y,ghost.rz),fade=clamp((FAR-ghost.rz)/40,0,1)*clamp((ghost.rz+EYE)/3,0,1);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.5*fade;const q=s*1.1;ctx.drawImage(glowOf(200),x-q,y-q,q*2,q*2);ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=.42*fade;frameShip(time,{x,y,size:s*.62,tilt:0,power:.6});ctx.globalAlpha=1;
  };
  const art=rocks(),halo=glowOf(look.hue+look.swing);
  for(let i=run.things.length-1;i>=0;i--){
    const o=run.things[i],rz=o.z-run.z;if(rz>FAR||rz<.5-EYE)continue; // not here yet, or already behind the camera
    if(ghost&&!ghost.drawn&&rz<ghost.rz&&(ghost.rz>0||shipDrawn))drawGhost();
    if(rz<0&&!shipDrawn)drawShip();
    const drift=o.sx||o.sy?Math.sin((o.at-run.pos)*.09):0;   // swaying rocks are always back on their mark when you get there
    const [x,y,s]=at(o.x+(o.sx||0)*drift,o.y+(o.sy||0)*drift,rz),r=o.r*s;
    if(x+r*2<0||x-r*2>width||y+r*2<0||y-r*2>height)continue;
    const seen=clamp((FAR-rz)/45,0,1)*(rz<0?clamp(1+rz/4,0,1):1);ctx.globalAlpha=seen;
    if(o.type==='rock'){
      if(!light){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=seen*(.42+.4*thump);ctx.drawImage(halo,x-r*1.75,y-r*1.75,r*3.5,r*3.5);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=seen;}
      ctx.save();ctx.translate(x,y);ctx.rotate(o.turn+(calm?0:o.spin*run.t));ctx.drawImage(art[o.look],-r*1.14,-r*1.14,r*2.28,r*2.28);ctx.restore();
    }else if(o.type==='gate'){
      const R=r*(o.hit?1.25:1+.05*thump);ctx.strokeStyle=o.hit?'#ffffff':flipped?'#ffe27a':'#6ff3e6';
      for(const [w,a] of light?[[.06,1]]:[[.34,.2],[.16,.45],[.06,1]]){ctx.globalAlpha=seen*a;ctx.lineWidth=Math.max(1,w*s);ctx.beginPath();ctx.arc(x,y,R,0,tau);ctx.stroke();}
    }else{const q=r*2.06*(1+.16*thump);ctx.drawImage(gemOf(o.type),x-q,y-q,q*2,q*2);}
    ctx.globalAlpha=1;
  }
  if(ghost&&!ghost.drawn&&ghost.rz>0)drawGhost();
  if(!shipDrawn)drawShip();
  if(ghost&&!ghost.drawn)drawGhost();
  ctx.textAlign='center';
  run.pops=run.pops.filter(p=>run.t-p.born<.9);
  for(const p of run.pops){
    const age=(run.t-p.born)/.9,[x,y]=at(p.x,p.y,0);
    ctx.globalAlpha=1-age*age;ctx.font='800 '+clamp(width*.045,15,22)+'px system-ui,sans-serif';
    ctx.strokeStyle='#08060f';ctx.lineWidth=5;const tx=clamp(x,70,width-70);
    ctx.strokeText(p.text,tx,y+64+age*22);ctx.fillStyle=p.color;ctx.fillText(p.text,tx,y+64+age*22);
  }
  ctx.globalAlpha=1;ctx.restore();
  if(!calm&&run.boom>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=run.boom**2*.8;const b=Math.max(width,height)*1.15;ctx.drawImage(glowOf(look.hue),vx-b,vy-b,b*2,b*2);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
  if(!calm&&run.flash>0){ctx.fillStyle='rgba(255,90,90,'+run.flash*.22+')';ctx.fillRect(0,0,width,height);}
  const say=(big,small,extra)=>{
    ctx.textAlign='center';ctx.lineWidth=7;ctx.strokeStyle='#08060fcc';
    ctx.font='900 '+clamp(width*.15,46,84)+'px system-ui,sans-serif';ctx.strokeText(big,width/2,height*.30);ctx.fillStyle='#f4f0ff';ctx.fillText(big,width/2,height*.30);
    ctx.font='700 '+clamp(width*.042,15,20)+'px system-ui,sans-serif';ctx.strokeText(small,width/2,height*.30+34);ctx.fillStyle='#b9f5ef';ctx.fillText(small,width/2,height*.30+34);
    if(extra){ctx.strokeText(extra,width/2,height*.30-clamp(width*.15,46,84)-4);ctx.fillStyle='#ffd1f3';ctx.fillText(extra,width/2,height*.30-clamp(width*.15,46,84)-4);}
  };
  const name='♫ '+TRACKS[run.kind].title;
  if(run.paused)say('Paused','Tap to keep going',name);
  else if(run.pos<0)say(String(Math.ceil(-run.pos/TRACKS[run.kind].count)),matchMedia('(pointer:coarse)').matches?'Drag anywhere to steer':'Drag or use the arrow keys',name);
  else if(run.t<.7&&!run.over)say('GO!',sprint?'Fly through the rings':run.kind==='junk'?'Grab the shiny bits':'Dodge everything');
  else if(run.finished)say(sprint?'Saturn!':'Nice!',sprint?run.t.toFixed(1)+' seconds'+(run.ghostBeat==null?'':run.ghostBeat>0?' · beat your ghost':' · ghost wins by '+(-run.ghostBeat).toFixed(1)+' s'):run.kind==='junk'?run.stars+' shiny bits':run.hits?run.hits+(run.hits===1?' dent':' dents'):'Not a scratch');
  ctx.textAlign='left';
  const left=burst?Math.max(0,(run.length-Math.max(0,run.pos))*run.step):0;
  setText('runMain',burst?Math.ceil(left)+' s':sprint?Math.max(0,run.t).toFixed(1)+' s':number(Math.max(0,runScore())));
  setText('runSub',burst?(run.kind==='junk'?run.stars+' shiny bits':run.hits+(run.hits===1?' dent':' dents')):sprint?Math.round(run.speed)+' u/s · '+run.gates+' rings'+(run.ghost&&run.pos>=0&&!run.over?' · ghost '+gapText(ghostGap()):''):run.streak>=5?'×'+Math.min(5,1+Math.floor(run.streak/5))+' stars':'Best '+number(ship.best[run.kind]||0));
  setText('runShields',sprint||burst?'':'◆'.repeat(Math.max(0,run.shields))+'◇'.repeat(3-Math.max(0,run.shields)));
  $('runProgress').style.width=burst?clamp(run.pos/run.length*100,0,100)+'%':sprint?clamp(run.z/COURSE*100,0,100)+'%':'0';
}
function pauseRun(){if(mode==='run'&&run&&!run.over)run.paused=true;}
function showResults(){
  const kind=run.kind,daily=run.daily,score=runScore(),old=ship.best[kind]||0,record=score>old;
  if(record)ship.best[kind]=score;
  save();
  const finished=settleMissions();
  const line=kind==='saturn-sprint'?run.t.toFixed(1)+' seconds · '+run.gates+' rings · '+run.stars+' stars':number(run.z)+' distance · '+run.stars+' stars · '+run.near+' close calls';
  openDialog(run.daily?'Today’s Asteroid Run':RUNS[kind].name,'<p class="big-score">'+number(score)+'</p><p class="centre">'+line+'</p><p class="centre">'+(record?(old?'New best! It was '+number(old)+'.':'Your first score on the board.'):'Your best is '+number(old)+'.')+'</p>'+(kind==='saturn-sprint'&&run.finished?'<p class="centre">'+ghostLine()+'</p>':'')+finished.map(m=>'<p class="centre"><strong>Mission complete: '+m.name+' · +'+number(m.points)+'</strong></p>').join('')+
    '<div class="stack-buttons">'+(window.GlowScores&&score>0?'<button class="primary" data-do="post">🏆 Post my score</button>':'')+'<button data-do="again">Fly it again</button><button data-do="leave">Back to the ship</button></div>');
  const act={post:async()=>{await postScore(daily?daily.mode:kind,score);if(mode==='run'){showRunMenuAfterPost(kind);}},again:()=>startRun(kind,daily&&dailyRun()),leave:()=>enterMode('flight')};
  for(const b of dialog.querySelectorAll('[data-do]'))b.onclick=()=>{closingForAction=true;dialog.close();act[b.dataset.do]();};
  sound(finished.length?'mission':'scan');save();
}
function ghostLine(){
  const beat=run.ghostBeat;
  if(beat==null)return 'Your ghost ship will race you next time.';
  if(beat>0)return 'You beat your ghost by '+beat.toFixed(1)+' s. This run is the new ghost.';
  return 'Your ghost was '+(-beat).toFixed(1)+' s faster. It keeps its fastest run.';
}
function showRunMenuAfterPost(){enterMode('flight');openRuns();}
function openRuns(){
  openDialog('Arcade runs',Object.entries(RUNS).filter(([,r])=>!r.burst).map(([id,r])=>'<div class="run-card"><h3>'+r.name+'</h3><p class="track">♫ '+TRACKS[id].title+' <span>'+TRACKS[id].style+'</span></p><p>'+r.blurb+'</p><p class="cap">YOUR BEST · '+number(ship.best[id]||0)+'</p><div class="routes"><button class="primary" data-run="'+id+'">Start</button>'+(window.GlowScores?'<button data-board="'+id+'">High scores</button>':'')+'</div>'+(id==='asteroid-run'&&dailyRun()?'<p>Today’s run is the same tunnel for everyone, with its own board. It changes at midnight.</p><div class="routes"><button class="primary" data-daily="go">Today’s run</button><button data-daily="board">Today’s board</button></div>':'')+'</div>').join(''));
  for(const b of dialog.querySelectorAll('[data-daily]'))b.onclick=async()=>{const d=dailyRun();if(b.dataset.daily==='go'){startRun('asteroid-run',d);return;}dialog.close();await GlowScores.board({game:'solar-drift',mode:d.mode,label:'Today’s Asteroid Run'});openRuns();};
  for(const b of dialog.querySelectorAll('[data-run]'))b.onclick=()=>startRun(b.dataset.run);
  for(const b of dialog.querySelectorAll('[data-board]'))b.onclick=async()=>{dialog.close();await GlowScores.board({game:'solar-drift',mode:b.dataset.board,label:RUNS[b.dataset.board].name});openRuns();};
}
