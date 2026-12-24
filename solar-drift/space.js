/* Solar Drift: what happens between worlds. Dust that streaks past, and one odd thing to run into per trip. */
'use strict';
const DUST_BOX=26;
const dust=Array.from({length:110},(_,i)=>[(i*7.31)%DUST_BOX,(i*11.17+3)%DUST_BOX,(i*17.93+9)%DUST_BOX]);
function drawDust({right,up,forward,f,cx,cy}){
  if(velocity<.4)return;
  const half=DUST_BOX/2,trail=mul(ship.vel,ship.reduced?.012:clamp(.035+velocity*.0012,0,.085));
  const speed=clamp(velocity/34,0,1);
  ctx.lineCap='round';
  for(const d of dust){
    const rel=d.map((v,i)=>((v-ship.pos[i])%DUST_BOX+DUST_BOX*1.5)%DUST_BOX-half);
    const z=dot(rel,forward);if(z<.7)continue;
    const back=add(rel,trail),zb=Math.max(.5,dot(back,forward));
    const x=cx+dot(rel,right)*f/z,y=cy-dot(rel,up)*f/z;
    if(x<-40||x>width+40||y<-40||y>height+40)continue;
    const near=clamp(1-z/half,0,1);
    ctx.strokeStyle='rgba(205,224,255,'+(near*(.25+.6*speed))+')';ctx.lineWidth=.7+near*1.7;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(cx+dot(back,right)*f/zb+.6,cy-dot(back,up)*f/zb);ctx.stroke();
  }
}

/* near: the thing ahead, or null. {kind, pos, age, visiting, met} */
const MEET_TIME=14;   // seconds to decide before it counts as Keep going
let near=null, leg={travel:0,used:false}, lastKind=null;
const ENCOUNTERS={
  van:{text:'A van. Smoking. In space.',go:'Pull over',draw:(p,t)=>drawVan(p,t)},
  pud:{text:'Flashing lights behind that rock…',go:'Pull over',draw:(p,t)=>drawPatrol(p,t)},
  mimsy:{text:'Someone is taking your picture.',go:'Say hi',draw:(p,t)=>drawPod(p,t)},
  comet:{text:'Is that… a dog?',go:'Get the dog',draw:(p,t)=>drawLostDog(p,'comet',t)},
  orbit:{text:'Something round is barking.',go:'Check it out',draw:(p,t)=>drawLostDog(p,'orbit',t)},
  junk:{text:'A trail of shiny space junk.',go:'Grab it',draw:drawJunk},
  shower:{text:'Asteroid shower ahead!',go:'Fly through it',skip:'Go around',draw:drawShower},
  whale:{text:'Something huge is singing out here…',go:'Sing along',draw:drawWhale},
  pizza:{text:'A little drone is beeping at you.',go:'Answer it',draw:drawDrone},
  ghost:{text:'A ghost ship drifts out of the dark. Wooo.',go:'Follow it',draw:drawGhost}
};
function drawWhale(p,t){
  const s=Math.sin(t*1.4);p.fillStyle='#4a6ad8';p.beginPath();p.ellipse(0,-22,34,15,0,0,tau);p.fill();
  p.fillStyle='#8fb0ff';p.beginPath();p.ellipse(4,-15,26,7,0,0,Math.PI);p.fill();
  p.fillStyle='#4a6ad8';p.beginPath();p.moveTo(-30,-22);p.lineTo(-50,-34+s*5);p.lineTo(-46,-22);p.lineTo(-50,-10+s*5);p.fill();
  oval(p,20,-26,2.4,2.4,'#fff');oval(p,20.6,-26,1.2,1.2,'#1a1220');
  for(let i=0;i<3;i++){const k=(t*.5+i/3)%1;p.fillStyle='rgba(255,230,150,'+(1-k)+')';p.font='12px system-ui';p.fillText('♪',26+k*16,-40-k*18+i*3);}
}
function drawDrone(p,t){
  for(const x of [-14,14]){line(p,[[x*.5,-24],[x,-30]],1.4,'#8a8f9c');oval(p,x,-31,8,1.6+Math.abs(Math.sin(t*30))*1.2,'rgba(220,230,255,.7)');}
  box(p,-10,-26,20,12,3,'#ff6f61');box(p,-12,-14,24,10,2,'#ffd35c');p.fillStyle='#b8401a';p.font='bold 7px system-ui';p.fillText('PIZZA',-10,-7);
  oval(p,6,-22,1.8,1.8,Math.sin(t*6)>0?'#7dffe0':'#2a5a50');
}
function drawGhost(p,t){
  p.globalAlpha=.55+.25*Math.sin(t*2);
  p.fillStyle='#d8e6ff';p.beginPath();p.moveTo(-30,-14);p.quadraticCurveTo(0,0,30,-14);p.lineTo(24,-24);p.lineTo(-24,-24);p.fill();
  line(p,[[0,-24],[0,-56]],2,'#d8e6ff');p.fillStyle='rgba(230,240,255,.8)';p.beginPath();p.moveTo(2,-54);p.quadraticCurveTo(22,-44+Math.sin(t*2)*3,2,-30);p.fill();
  oval(p,-10,-20,2,2,'#7dffe0');oval(p,10,-20,2,2,'#7dffe0');p.globalAlpha=1;
}
function drawJunk(p,t){
  for(let i=0;i<7;i++){const a=t*.5+i*.9,x=Math.cos(a)*(10+i*3),y=-20+Math.sin(a*1.3)*16;p.save();p.translate(x,y);p.rotate(a*2);box(p,-4,-3,8,6,1,['#ffd35c','#8fe0ff','#ff9fb0','#c9ee7e'][i%4]);p.restore();}
}
function drawShower(p,t){
  const art=rocks();
  for(let i=0;i<8;i++){const x=Math.cos(i*2.4)*(12+i*3),y=-20+Math.sin(i*2.4)*18,r=6+i%3*4;p.save();p.translate(x,y);p.rotate(t*.6+i);p.drawImage(art[i%5],-r,-r,r*2,r*2);p.restore();}
}
function newLeg(){leg={travel:0,used:false};}
function likelyMeetings(){
  const list=[];
  if(!questStage('van')||hasItem('cell')&&questOpen('van'))list.push('van','van','van','van');
  if(!questStage('tourist'))list.push('mimsy','mimsy');
  if(questStage('speeding')!==DONE)list.push('pud','pud');
  for(const id of ['comet','orbit'])if(!ship.dogs.includes(id))list.push(id,id);
  list.push('junk','shower','whale','ghost');
  if(!ship.delivery)list.push('pizza','pizza');
  return list;
}
function spawnMeeting(kind){
  // Newcomers always meet Blorp first; after that it is a surprise.
  if(!kind){
    const options=likelyMeetings().filter(k=>k!==lastKind);
    kind=!questStage('van')&&lastKind===null?'van':options[Math.floor(Math.random()*options.length)];
  }
  const dir=velocity>1?unit(ship.vel):flightBasis(ship.yaw,ship.pitch,0)[2],side=unit(cross(dir,[0,1,0]));
  near={kind,pos:add(add(ship.pos,mul(dir,Math.max(22,velocity*1.5))),mul(side,Math.random()<.5?3:-3)),age:0,visiting:false,side:Math.random()<.5?1.1:-1.1};
  leg.used=true;lastKind=kind;
  setText('meetText',ENCOUNTERS[kind].text);setText('meetGo',ENCOUNTERS[kind].go);setText('meetSkip',ENCOUNTERS[kind].skip||'Keep going');
  $('meet').hidden=false;sound('meet');
}
// With something waiting, the ship eases down and holds a few lengths short of it.
function meetingSpeed(limit){
  if(!near||near.ignored||near.visiting)return limit;
  return Math.min(limit,clamp((length(sub(near.pos,ship.pos))-6)*.8,0,9));
}
function skipMeeting(){if(near)near.ignored=true;$('meet').hidden=true;}
function visitMeeting(){
  if(!near||near.visiting)return;
  near.visiting=true;near.resume=cruise;cruise=false;align=false;braking=false;$('meet').hidden=true;
}
function clearMeeting(){near=null;$('meet').hidden=true;}
function encounterStep(dt){
  if(mode!=='flight'||talking)return;
  leg.travel+=velocity*dt;
  if(!near){
    const target=bodies[ship.target],left=target?rangeTo(target)-safetyRadius(target):60;
    const closest=Math.min(...Object.values(bodies).map(b=>rangeTo(b)-b.radius));
    if(!leg.used&&velocity>6&&leg.travel>9&&left>15&&closest>5)spawnMeeting();
    return;
  }
  near.age+=dt;
  const gap=sub(near.pos,ship.pos),distance=length(gap),[,,forward]=flightBasis(ship.yaw,ship.pitch,ship.roll);
  if(near.visiting){
    const aim=unit(gap);
    ship.yaw=wrapAngle(ship.yaw+wrapAngle(Math.atan2(aim[0],aim[2])-ship.yaw)*Math.min(1,dt*4));
    ship.pitch+=(Math.asin(clamp(aim[1],-1,1))-ship.pitch)*Math.min(1,dt*4);
    const pace=clamp((distance-4.4)*2.4,0,26);
    ship.vel=mul(aim,pace);velocity=pace;ship.orbit=null;ship.pos=add(ship.pos,mul(ship.vel,dt));enginePower=clamp(pace/26,0,1);
    if(distance<4.7&&!near.met){near.met=true;ship.vel=[0,0,0];velocity=0;meet(near);}
    return;
  }
  if(!near.ignored){
    // It pulls up in front of you, whichever way you are pointing, so it cannot be missed.
    const spot=add(add(ship.pos,mul(forward,8.5)),mul(unit(cross(forward,[0,1,0])),near.side));
    near.pos=add(near.pos,mul(sub(spot,near.pos),1-Math.exp(-dt*1.5)));
    $('meetTime').style.width=clamp(100-near.age/MEET_TIME*100,0,100)+'%';
    if(near.age>MEET_TIME)skipMeeting();
  }else if(dot(gap,forward)<-2)clearMeeting();
  if(near&&distance>70)clearMeeting();
}
async function meet(it){
  const scene=MEETINGS[it.kind],t=await scene();
  if(near===it)clearMeeting();
  if(t!=='away'&&mode==='flight'&&it.resume&&ship.target&&ship.orbit!==ship.target&&!cruise)toggleCruise();
  celebrate();
}
async function joinDog(id){
  const fresh=findDog(id);sound('dog');
  await talk(id,[DOGS.find(d=>d.id===id).line,fresh?'+'+DOG_POINTS+' points. Found '+ship.dogs.length+' of '+DOGS.length+' dogs.':'Good dog.']);
}
// Small flying bursts borrow the run engine, pay a little, then drop you back where you were.
function burst(kind){
  return new Promise(resolve=>{startRun(kind);run.finishBurst=result=>{enterMode('flight');resolve(result);};});
}
const MEETINGS={
  async van(){
    if(takeItem('cell')){
      await talk('blorp',['You found one! You beautiful weirdo.','Listen to her purr. Fly safe, buddy.']);finishQuest('van');return;
    }
    if(questOpen('van')){await talk('blorp',['No fuel cell yet? No rush.','I have snacks. And smoke.']);return;}
    const pick=await talk('blorp',['Oh thank goodness. A taxi!','…You’re not a taxi. My van is dead.','I left a spare fuel cell in a cave on the Moon.'],['I’ll get it','Not now']);
    if(pick===0){startQuest('van');await talk('blorp',['You’re a legend. I’ll be right here.','Obviously.']);}
  },
  async mimsy(){
    const pick=await talk('mimsy',['Hold still! Perfect. Very… spaceship.','I need the big one next: Olympus Mons!','Scan it from orbit, then meet me at the top?'],['Deal','Not now']);
    if(pick===0){startQuest('tourist');if(ship.discoveries.includes('mars:0'))advanceQuest('tourist');await talk('mimsy',['Wear something nice!']);}
  },
  async pud(){
    const choices=['Race you','Not today'];if(hasItem('snack'))choices.splice(1,0,'Offer noodles');
    const pick=await talk('pud',['Pull over! Do you know how fast you were going?','I don’t either. My speed-o-thing broke. But FAST.','Settle it like pilots. Through those rocks!'],choices);
    startQuest('speeding');
    if(choices[pick]==='Offer noodles'){takeItem('snack');await talk('pud',['Are those Zizi’s? Extra spicy?','I saw nothing. You were parked.']);finishQuest('speeding');return;}
    if(pick!==0){await talk('pud',['I’ll be watching you. From a distance.','I’m quite slow.']);return;}
    const {hits,quit}=await burst('shower');
    if(quit)return 'away';
    if(hits<=3){await talk('pud',['Whoa. Okay. You’re good.','Case closed. Please teach me that.']);finishQuest('speeding');}
    else await talk('pud',['Ha! '+hits+' dents! Justice!','Rematch any time, rock magnet.']);
  },
  comet:()=>joinDog('comet'),
  orbit:()=>joinDog('orbit'),
  async junk(){const {stars,quit}=await burst('junk');if(!quit)notify('Space junk · +'+addBonus(Math.min(150,stars*5)));},
  async whale(){
    sound('scan');
    await talk('A space whale',['Hmmmmmmm. Mmmmmmm. Ooooooo.','It sings louder when you join in. The whole ship hums.','Then it swims off, leaving a trail of glittering stars.']);
    notify('Whale song · +'+addBonus(100));
  },
  async pizza(){
    if(ship.delivery){await talk('Pizza drone',['BEEP. YOU ALREADY HAVE A PIZZA. DELIVER IT FIRST. BEEP.']);return;}
    const options=Object.keys(WALKS).filter(k=>k!==ship.orbit),world=options[Math.floor(Math.random()*options.length)];
    const pick=await talk('Pizza drone',['BEEP. MY PROPELLERS ARE TIRED.','THIS PIZZA IS FOR '+WALKS[world].name.toUpperCase()+'. CAN YOU TAKE IT?','LAND THERE AND THEY WILL FIND YOU. BEEP.'],['I’ll take it','No thanks']);
    if(pick===0){ship.delivery={world};save();banners.push({small:'Delivery job',big:'Pizza for '+WALKS[world].name,foot:'Land there to deliver it'});}
  },
  async ghost(){
    await talk('The ghost ship',['Wooooooo.','A spooky voice: “Have you seen my dog? He’s… a ghost too.”','The ship fades away, and a trail of glowing stars is left where it was.']);
    notify('Spooky stars · +'+addBonus(120));
  },
  async shower(){const {hits,quit}=await burst('shower');if(!quit)notify((hits?hits+(hits===1?' dent':' dents'):'Not a scratch!')+' · +'+addBonus(Math.max(0,150-hits*25)));}
};
function drawMeeting(time,{right,up,forward,f,cx,cy}){
  if(!near)return;
  const gap=sub(near.pos,ship.pos),z=dot(gap,forward);
  if(z<.6)return;
  const x=cx+dot(gap,right)*f/z,y=cy-dot(gap,up)*f/z,s=f/z*1.9/40,t=time/1000;
  if(s<.55){
    const pulse=.5+.5*Math.sin(t*6);ctx.strokeStyle='rgba(255,200,110,'+(.35+.6*pulse)+')';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(x,y,15+pulse*6,0,tau);ctx.stroke();
  }
  ctx.save();ctx.translate(x,y+s*20);ctx.scale(s,s);ENCOUNTERS[near.kind].draw(ctx,t);ctx.restore();
}
