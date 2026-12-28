/* Solar Drift: landing and walking. Each world is a small globe seen from the side; x runs around its edge.
   Heights are measured up from the globe's base circle. */
'use strict';
const GLOBE=400, BASE_LAP=2*Math.PI*GLOBE, AREAS=5, LAP=BASE_LAP*AREAS, RUN_SPEED=88, REACH=38;
const arc=(a,b)=>{const d=((a-b)%LAP+LAP*1.5)%LAP-LAP/2;return d;};   // shortest signed way round from b to a
const bump=(x,centre,w,h)=>{const d=Math.abs(arc(x,centre))/(w/2);return d>=1?0:h*(.5+.5*Math.cos(Math.PI*d));};
const pit=(x,centre,w,h)=>{const d=Math.abs(arc(x,centre))/(w/2);return d<.8?-h*Math.cos(Math.PI/2*(d/.8)**2.2)+(d>.62?(d-.62)/.18*9:0):d<1.15?9*(1-(d-.8)/.35):0;};
let walk=null;
const walkKeys=new Set();
const WALKS={
  moon:{
    name:'The Moon',mood:'moon',gravity:170,jump:192,ground:['#d6d4e6','#8d89ad','#3a3560'],rim:'#f5f3ff',dustColour:'#e9e6ff',
    height:x=>5*Math.sin(x*tau/BASE_LAP*9)+3*Math.sin(x*tau/BASE_LAP*23)+pit(x,980,330,92)+bump(x,2230,320,44),
    ledges:[[770,46,92],[1330,50,52],[1410,50,112],[1492,50,172]],
    cave:[1660,1930],
    bits:[[300,8,40],[1010,9,-20],[1450,6,210],[2230,9,90]]
  },
  mars:{
    name:'Mars',mood:'mars',gravity:420,jump:262,ground:['#f3a071','#c25c42','#5a2140'],rim:'#ffd2a0',dustColour:'#ffc48f',
    height:x=>6*Math.sin(x*tau/BASE_LAP*7)+3*Math.sin(x*tau/BASE_LAP*19)+pit(x,1090,230,118)+bump(x,1690,640,205),
    ledges:[[1040,40,-28],[1150,40,16],[2030,46,56],[2105,46,104]],
    bits:[[170,7,48],[1090,8,50],[1500,9,150],[2105,6,150]]
  }
};
const bitPlaces=key=>WALKS[key].bits.flatMap(([x,n,alt],k)=>Array.from({length:n},(_,i)=>({id:key+k+'-'+i,x:x+(i-(n-1)/2)*23,alt:alt+26*Math.sin(Math.PI*(i+.5)/n)})));
const LANDABLE=key=>!!WALKS[key];

/* ---- things in each world: {x, label, act, draw(p,t), front(p,t), when(), alt} ---- */
const fact=(title,text)=>()=>talk(title,[text]);
function local(x,seed,lines){
  return {x,seed,npc:true,label:'Talk',draw(p,t){drawAlien(p,localLook(seed),{t:t+seed,dir:this.dir||1,talk:talking?.who===seed});},act:()=>talk(seed,lines[Math.floor(Math.random()*lines.length)])};
}
function npc(x,who,act,when){return {x,npc:true,label:'Talk',when,draw(p,t){drawAlien(p,ALIENS[who],{t,dir:this.dir||1,talk:talking?.who===who});},act,mark:()=>askingFor(who)};}
// cover(p) is drawn in front, so only an ear or a tail gives the dog away.
function hiddenDog(x,id,cover,dir=1){
  return {x,dog:id,label:'Search',when:()=>!ship.dogs.includes(id),draw(p,t){drawDog(p,id,{t,dir,bare:true});},act:()=>joinDog(id),cover};
}
function ball(x,id){return {x,label:'Grab',when:()=>!ship.balls.includes(id),draw(p,t){oval(p,0,-4,4,4,'#fff');oval(p,-1,-5,1.2,1.2,'#d8dcec');sparkle(p,0,-16,t);},
  async act(){const met=questStage('golf');grabBall(id);sound('shield');await talk('A golf ball',[met?(ship.balls.length===3?'That’s all three. Back to Grutt!':ship.balls.length+' of 3. Grutt will be thrilled.'):'On the Moon. Somebody must be missing this.']);}};}
function sparkle(p,x,y,t){const r=4+Math.sin(t*5)*1.6;p.fillStyle='#ffe9a0';p.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,d=k%2?r*.3:r;p.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d);}p.fill();}
function boulder(p,w,h,a,b){p.fillStyle=shade(p,0,-h*.5,w*.6,a,b);p.beginPath();p.moveTo(-w/2,3);p.quadraticCurveTo(-w*.56,-h*.6,-w*.24,-h*.9);p.quadraticCurveTo(0,-h*1.12,w*.27,-h*.84);p.quadraticCurveTo(w*.56,-h*.5,w/2,3);p.fill();oval(p,-w*.12,-h*.5,w*.1,h*.09,'rgba(20,10,40,.22)');oval(p,w*.18,-h*.3,w*.13,h*.1,'rgba(20,10,40,.22)');}
function signpost(x,title,text){return {x,label:'Read',draw(p){line(p,[[0,0],[0,-17]],3,'#a9794d');box(p,-12,-30,24,15,2.5,'#e8c08a');for(const y of [-26,-21.5])line(p,[[-8,y],[8,y]],1.5,'#85603a');},act:fact(title,text)};}
// A small "!" over anyone with something to say about a quest.
function askingFor(who){
  if(who==='grutt')return !questStage('golf')||questStage('golf')===2||hasItem('order');
  if(who==='zizi')return !questStage('noodles');
  return who==='mimsy';
}
async function meetGrutt(){
  if(takeItem('order')){
    const hot=ship.noodleLeft>0;ship.noodleLeft=null;
    await talk('grutt',hot?['Noodles! Still steaming!','Finest lunch on this whole rock.']:['Lukewarm. Like my putting.','Still. Thank you, kid.']);
    finishQuest('noodles',hot?QUEST_POINTS:LANDING_POINTS);giveItem('snack');
    await talk('Extra noodles',['Grutt is full. You pocket the leftovers.']);return;
  }
  const stage=questStage('golf');
  if(stage===DONE){await talk('grutt',[['Shh. I’m putting.','Low gravity. High standards.'],['Four under par. Don’t ask which hole.']][Math.floor(Math.random()*2)]);return;}
  if(stage===2||ship.balls.length===3){startQuest('golf');await talk('grutt',['All three! Let me see… yes. Round.','You may call me Grutt. You have earned it.']);finishQuest('golf');return;}
  if(stage===1){await talk('grutt',['Still '+(3-ship.balls.length)+' missing. I hit them far.','I am very, very strong.']);return;}
  const pick=await talk('grutt',['Quiet, please. This is a golf course.','I had three balls. One small swing…','Find them and I’ll let you watch me play.'],['Wow. Okay','Maybe later']);
  if(pick===0)startQuest('golf');
}
async function meetZizi(){
  const stage=questStage('noodles');
  if(stage===DONE){giveItem('snack');await talk('zizi',['Grutt said they were “adequate”. High praise!','Here, one for the road.']);return;}
  if(stage===1){if(!hasItem('order'))giveItem('order');await talk('zizi',['Why are you still here? GO!','They cool down the second you take off!']);return;}
  const pick=await talk('zizi',['Hot noodles! Cold planet! Good business!','Old Grutt on the Moon ordered a large.','It’s still hot for '+NOODLE_TIME+' seconds after you take off.'],['I’ll deliver it','Not now']);
  if(pick===0){startQuest('noodles');giveItem('order');ship.noodleLeft=null;save();await talk('zizi',['Hold it level! Don’t lick it!']);}
}
async function meetMimsy(){
  if(questStage('tourist')!==2)return;
  await talk('mimsy',['You made it! Highest mountain around!','Squeeze in. Say “tectonics”!']);
  walk.flash=1;sound('mission');
  await talk('mimsy',['You blinked. It’s perfect.','I’m putting this one on my fridge.']);finishQuest('tourist');
}
function buildThings(key){
  const shipThing={x:0,label:'Take off',act:async()=>takeOff(),ship:true};
  if(key==='moon')return [shipThing,
    {x:118,draw(p,t){line(p,[[0,0],[0,-44]],2,'#dfe3f2');p.fillStyle='#8f6bff';p.beginPath();p.moveTo(1,-43);for(let i=0;i<=8;i++)p.lineTo(1+i*3.2,-43+Math.sin(i*.8+t*2)*1.4);for(let i=8;i>=0;i--)p.lineTo(1+i*3.2,-28+Math.sin(i*.8+t*2)*1.4);p.fill();oval(p,13,-35.5,4,4,'#ffd35c');}},
    local(205,3,[['Nice boots.','I don’t have feet. Just saying.'],['Jump off something tall.','Trust me. It’s the best part.']]),
    hiddenDog(322,'biscuit',p=>{for(const x of [-28,28])line(p,[[x*.5,-18],[x,0]],2.6,'#c9a25a');box(p,-22,-32,44,16,3,'#d8b565');box(p,-22,-25,44,3,0,'#a67c33');box(p,-13,-47,26,17,5,'#c8cde0');box(p,-6,-43,9,7,1.5,'#39466f');},-1),
    local(452,8,[['Did you hear barking?','I hear barking.'],['I come here for the quiet.','Then a spaceship landed.']]),
    npc(575,'grutt',meetGrutt),
    {x:655,draw(p,t){oval(p,0,-.5,11,2.6,'#1a1433');line(p,[[0,0],[0,-38]],1.5,'#f1f2ff');p.fillStyle='#ff7a8a';p.beginPath();p.moveTo(0,-38);p.lineTo(15,-33+Math.sin(t*3));p.lineTo(0,-28);p.fill();}},
    {...ball(770,'a'),alt:92},
    signpost(835,'Tycho','A crater 85 km wide, dug out about 108 million years ago.'),
    ball(985,'b'),
    hiddenDog(1035,'pickles',p=>boulder(p,48,33,'#bcb8d4','#57527c'),-1),
    local(1215,14,[['I fell in the crater once.','Took me a week to climb out.'],['Three eyes, that dog. THREE.']]),
    {...ball(1492,'c'),alt:172},
    signpost(1630,'The cave','Old lava tunnels really do run under the Moon.'),
    {x:1740,label:'Grab',when:()=>questStage('van')!==DONE&&!hasItem('cell'),draw(p,t){const g=.5+.5*Math.sin(t*4);oval(p,0,-12,17,17,'rgba(110,255,220,'+(.14+.14*g)+')');box(p,-6,-21,12,20,3,'#39466f');box(p,-4,-18,8,13,2,'#7dffe0');box(p,-3,-24,6,4,1,'#aab4cf');},
      async act(){giveItem('cell');if(questStage('van')===1)advanceQuest('van');sound('shield');await talk('A fuel cell',[questStage('van')?'Still glowing. Blorp’s van is out in space.':'Glowing nicely. Somebody will want this.']);}},
    {x:1845,dog:'rufus',label:'Say hello',when:()=>!ship.dogs.includes('rufus'),draw(p,t){drawDog(p,'rufus',{t,dir:arc(walk.x,1845)<0?-1:1});},act:()=>joinDog('rufus')},
    local(2080,21,[['That’s Earth up there.','Looks loud.'],['Somebody’s van went by smoking.','Not my business.']]),
    {x:2230,draw(p){for(const x of [-16,16]){oval(p,x,-7,7.5,7.5,'#5a5f80');oval(p,x,-7,4,4,'#b9bfd8');}line(p,[[-20,-13],[20,-13]],3.6,'#d9bd74');line(p,[[-4,-14],[-9,-27]],3,'#eceffa');line(p,[[12,-14],[15,-31]],1.5,'#eceffa');p.strokeStyle='#eceffa';p.lineWidth=1.8;p.beginPath();p.arc(15,-35,6,.2,2.9);p.stroke();}},
    local(2390,11,[['Parking is free here.','Everything is free here.']])
  ];
  return [shipThing,
    {x:130,label:'Pet',roam:1,draw(p,t){const d=this.dir||1;p.save();p.scale(d,1);for(const x of [-15,-2,12]){oval(p,x,-5,5.4,5.4,'#39324e');oval(p,x,-5,2.4,2.4,'#c5bfd6');}box(p,-18,-18,34,9,3,'#f4f2ff');box(p,-15,-20,20,3,1,'#4b63b8');line(p,[[9,-18],[10,-34]],2.2,'#d9d4ea');box(p,4,-41,15,8,3,'#f4f2ff');oval(p,15,-37,2.7,2.7,'#39324e');oval(p,15.6,-37.6,.9,.9,'#9ff7ee');p.restore();},act:()=>talk('A little rover',['Beep. It would like to show you a rock.','It is a very good rock.'])},
    local(300,5,[['Welcome to town!','That’s it. You’ve seen it.'],['Red dust. In everything.','In my EYES. All of them.']]),
    {x:392,draw(p,t){dome(p,t,42,'#8fe0ff');}},
    local(465,10,[['Zizi’s noodles changed my life.','Now I’m always hungry.'],['Someone tiny keeps growling at me.']]),
    {x:545,draw(p,t){dome(p,t,56,'#ffb4e6');}},
    hiddenDog(628,'moose',p=>{box(p,-17,-17,20,18,2,'#b5774a');box(p,0,-13,18,14,2,'#d09562');line(p,[[-17,-8],[3,-8]],1.4,'#7f4d2c');line(p,[[0,-6],[18,-6]],1.4,'#94602f');},1),
    npc(800,'zizi',meetZizi),
    {x:838,front:1,draw(p,t){box(p,-58,-24,58,25,3,'#7c2f4c');box(p,-62,-27,66,5,2,'#ffd9a8');for(const x of [-60,1])line(p,[[x,-24],[x,-72]],3,'#5c2540');
      for(let i=0;i<6;i++)box(p,-66+i*12.4,-80,12.4,13,2,i%2?'#fff3e0':'#ff6f61');
      for(let i=0;i<3;i++){const k=(t*.5+i/3)%1;oval(p,-44+i*3,-34-k*26,2+k*4,2+k*4,'rgba(255,255,255,'+.35*(1-k)+')');}
      p.fillStyle='#ff6f61';p.beginPath();p.arc(-44,-33,7,0,Math.PI);p.fill();p.font='700 8px system-ui';p.fillStyle='#ffe6a3';p.textAlign='center';p.fillText('NOODLES',-29,-10);p.textAlign='left';}},
    local(905,17,[['The line starts behind me.','There’s no line. But still.']]),
    signpost(968,'The canyon','Valles Marineris is about 4,000 km long. This bit is the cute end.'),
    hiddenDog(1098,'dusty',p=>boulder(p,46,30,'#e58e63','#7c2f45'),1),
    local(1265,2,[['You jumped it? I walk around.','The whole planet.']]),
    signpost(1372,'Olympus Mons','The tallest volcano we know of: about 22 km high. Keep climbing.'),
    npc(1690,'mimsy',meetMimsy,()=>questStage('tourist')===2),
    {x:1728,draw(p,t){line(p,[[0,0],[0,-40]],2,'#fff3e0');p.fillStyle='#ffd35c';p.beginPath();p.moveTo(0,-40);p.lineTo(20,-34+Math.sin(t*4)*1.5);p.lineTo(0,-28);p.fill();}},
    hiddenDog(1968,'noodle',p=>{boulder(p,34,30,'#e58e63','#7c2f45');},-1),
    {x:2105,draw(p,t){}},
    {x:2225,draw(p,t){for(const [x,h,a,c] of [[-22,30,-.3,'#ff8fd2'],[-8,52,-.08,'#b98cff'],[9,40,.14,'#8ff0e4'],[23,24,.36,'#ff8fd2']]){p.save();p.translate(x,2);p.rotate(a);p.globalAlpha=.86;p.fillStyle=c;p.beginPath();p.moveTo(-6,0);p.lineTo(-5,-h*.7);p.lineTo(0,-h);p.lineTo(5,-h*.66);p.lineTo(6,0);p.fill();p.fillStyle='rgba(255,255,255,.4)';p.beginPath();p.moveTo(-5,-h*.7);p.lineTo(0,-h);p.lineTo(-1,0);p.lineTo(-5,0);p.fill();p.restore();}oval(p,0,-16,44,30,'rgba(200,140,255,'+(.10+.07*Math.sin(t*2))+')');}},
    local(2350,23,[['The crystals hum at night.','It’s a whole vibe.'],['Lo-fi planet, this one.']])
  ];
}
function dome(p,t,r,c){
  p.fillStyle=c+'38';p.beginPath();p.arc(0,0,r,Math.PI,0);p.fill();p.strokeStyle=c;p.lineWidth=2;p.stroke();
  p.lineWidth=.8;p.globalAlpha=.5;for(const k of [.35,.7]){p.beginPath();p.ellipse(0,0,r*k,r,0,Math.PI,0);p.stroke();}p.globalAlpha=1;
  box(p,-r*.55,-r*.42,r*.5,r*.42,2,'#fff0dc');p.fillStyle='#c95d58';p.beginPath();p.moveTo(-r*.62,-r*.42);p.lineTo(-r*.3,-r*.68);p.lineTo(r*.02,-r*.42);p.fill();box(p,-r*.36,-r*.24,r*.14,r*.24,1,'#7c3a5c');
  line(p,[[r*.36,0],[r*.36,-r*.36]],2.4,'#7a5040');oval(p,r*.36,-r*.45,r*.2,r*.2,'#7ddc93');oval(p,r*.24,-r*.36,r*.13,r*.13,'#5cbf83');
  box(p,-r-3,-4,r*2+6,6,3,'#e9e4f5');
}

/* ---- walking ---- */
function landOn(key){
  if(!LANDABLE(key)||ship.orbit!==key||talking)return;
  const first=!ship.landed.includes(key);
  walk={key,world:WALKS[key],t:0,phase:'landing',x:0,y:0,vx:0,vy:0,dir:1,grounded:true,cam:0,trail:[],floats:[],busy:false,run:0,bark:1,flash:0,
    pad:0,drop:null,pack:[],things:buildThings(key),bits:bitPlaces(key).filter(b=>!ship.bits.includes(b.id)),total:bitPlaces(key).length,first};
  const pad=walk.things.find(o=>o.ship);if(pad)Object.defineProperty(pad,'x',{get:()=>walk?walk.pad:0,configurable:true});
  enterMode('surface');sound('land');flashUntil=0;
}
// Call the ship down next to you, wherever you are.
function callShip(){
  if(!walk||walk.phase!=='walk'||talking||walk.challenge)return;
  const near=walk.things.find(o=>o.ship);if(near&&Math.abs(arc(walk.pad,walk.x))<140)return;
  walk.pad=((walk.x+walk.dir*70)%LAP+LAP)%LAP;walk.drop=walk.t;sound('land');
}
function takeOff(){if(walk&&walk.phase==='walk'){walk.phase='leaving';walk.t=0;walkKeys.clear();sound('land');}}
function leaveSurface(){
  const key=walk?.key;walk=null;
  if(key==='mars'&&hasItem('order')&&ship.noodleLeft===null)ship.noodleLeft=NOODLE_TIME;
  newLeg();save();enterMode('flight');celebrate();
}
function footing(x,y){
  // Highest thing to stand on at or just below these feet.
  let best=walk.world.height(x);
  for(const [lx,w,alt] of walk.world.ledges)if(Math.abs(arc(x,lx))<w/2+4&&alt<=y+3&&alt>best)best=alt;
  return best;
}
const thingAlt=o=>o.alt??walk.world.height(o.x);
function nearestThing(){
  let best=null,gap=REACH;
  for(const o of walk.things){
    if(walk.challenge&&(o.job||o.label==='Ring dash'))continue;
    if(!o.act||o.when&&!o.when()||Math.abs(thingAlt(o)-walk.y)>46)continue;
    const d=Math.abs(arc(o.x,walk.x))-(o.npc||o.dog?6:0);if(d<gap){gap=d;best=o;}
  }
  return best;
}
async function surfaceAct(){
  if(talking){nextLine();return;}
  if(!walk||walk.phase!=='walk'||walk.busy)return;
  const here=walk,o=nearestThing();if(!o)return;
  walk.busy=true;walkKeys.clear();
  if(o.npc){o.dir=arc(walk.x,o.x)<0?-1:1;}
  if(Math.abs(arc(o.x,walk.x))>2)walk.dir=arc(o.x,walk.x)<0?-1:1;
  try{await o.act();}finally{here.busy=false;if(walk===here)celebrate();}
}
function surfaceStep(dt){
  const w=walk.world;walk.t+=dt;walk.flash=Math.max(0,walk.flash-dt*1.6);
  const long=ship.reduced?.5:1;
  if(walk.phase==='landing'){
    if(walk.t>2.6*long){
      walk.phase='walk';walk.x=walk.pad+26;walk.y=w.height(walk.x)+22;walk.vy=60;walk.grounded=false;
      if(walk.first){ship.landed.push(walk.key);save();banners.push({small:'First steps on',big:w.name,foot:'+'+LANDING_POINTS+' points'});mission();}
    }
    return;
  }
  if(walk.phase==='leaving'){if(walk.t>1.9*long)leaveSurface();return;}
  const held=k=>walkKeys.has(k),still=walk.busy||!!talking;
  const push=still?0:(held('right')-held('left'));
  walk.vx+=(push*RUN_SPEED-walk.vx)*Math.min(1,dt*(walk.grounded?11:5));
  if(push)walk.dir=push;
  if(!swimStep(dt,held,still)){
  if(held('jump')&&walk.grounded&&!still){walk.vy=w.jump;walk.grounded=false;sound('jump');}
  if(!held('jump')&&!walk.boost&&walk.vy>w.jump*.45)walk.vy-=w.gravity*1.6*dt;   // let go early for a smaller hop
  const before=walk.y;
  walk.x=((walk.x+walk.vx*dt)%LAP+LAP)%LAP;
  if(walk.grounded){
    const floor=footing(walk.x,walk.y+7);
    if(floor<walk.y-9){walk.grounded=false;walk.vy=0;}else walk.y=floor;
  }
  if(!walk.grounded){
    walk.vy=Math.max(-420,walk.vy-w.gravity*dt);walk.y+=walk.vy*dt;
    const floor=footing(walk.x,Math.max(before,walk.y));
    if(walk.vy<=0&&walk.y<=floor||walk.y<w.height(walk.x)){walk.y=Math.max(floor,w.height(walk.x));if(walk.vy<-150)puff(walk.x,walk.y);walk.vy=0;walk.grounded=true;walk.boost=false;}
  }
  }
  walk.run+=((walk.grounded?Math.min(1,Math.abs(walk.vx)/RUN_SPEED):0)-walk.run)*Math.min(1,dt*14);
  walk.cam+=(walk.y-walk.cam)*Math.min(1,dt*3.6);
  // The dog keeps to your footprints, a little way back.
  const tail=walk.trail;
  if(!tail.length||Math.abs(arc(walk.x,tail.at(-1).x))>2||Math.abs(walk.y-tail.at(-1).y)>2)tail.push({x:walk.x,y:walk.y,dir:walk.dir,air:!walk.grounded});
  while(tail.length>16+packDogs().length*11)tail.shift();
  for(const o of walk.things){
    if(o.roam&&!still){o.home??=o.x;o.x=o.home+Math.sin(walk.t*.35)*46;o.dir=Math.cos(walk.t*.35)<0?-1:1;}
    else if(o.npc&&!walk.busy&&Math.abs(arc(o.x,walk.x))<120)o.dir=arc(walk.x,o.x)<0?-1:1;
  }
  // Geysers, updrafts and flares throw you up when you step on them.
  if(walk.grounded&&!still)for(const o of walk.things)if(o.launch&&Math.abs(arc(o.x,walk.x))<13&&Math.abs(walk.y-w.height(o.x))<8){walk.vy=o.launch;walk.grounded=false;walk.boost=true;sound('jump');break;}
  for(const b of walk.bits)if(Math.abs(arc(b.x,walk.x))<17&&Math.abs(b.alt-(walk.y+20))<27){
    b.got=true;ship.bits.push(b.id);sound('star',ship.bits.length);
  }
  if(walk.bits.some(b=>b.got)){walk.bits=walk.bits.filter(b=>!b.got);save();}
  areaStep(dt);
  // Hidden dogs bark, louder as you get close.
  walk.bark-=dt;
  if(walk.bark<0&&!still){
    walk.bark=1.4+Math.random()*1.6;
    const hidden=walk.things.filter(o=>o.dog&&o.when()).map(o=>({o,d:Math.abs(arc(o.x,walk.x))})).sort((a,b)=>a.d-b.d)[0];
    if(hidden&&hidden.d<300&&hidden.d>REACH){
      const loud=1-hidden.d/300;sound('bark',.2+loud*.8);
      if(hidden.d<190)walk.floats.push({text:'woof',x:hidden.o.x,alt:thingAlt(hidden.o)+42,born:walk.t});
    }
  }
  walk.floats=walk.floats.filter(q=>walk.t-q.born<(q.life||1.1));
}
function puff(x,alt){if(!ship.reduced)for(const d of [-1,1])walk.floats.push({puff:d,x,alt,born:walk.t,life:.5});}

/* ---- drawing ---- */
function surfaceSky(time,turn){
  if(walk.key==='moon'){
    sky(turn*.5+.4,.12);
    const r=Math.min(width,height)*.15,x=width*.74-Math.sin(turn)*width*.22,y=height*.27;
    drawGlobe(ctx,bodies.earth,x,y,r,.6+time*.00002,.2,detail(r,240),.3,[-.6,.35,.7]);
    return;
  }
  const g=ctx.createLinearGradient(0,0,0,height);
  for(const [at,c] of [[0,'#2a1650'],[.32,'#7c2f6e'],[.58,'#d9695c'],[.8,'#ffb070']])g.addColorStop(at,c);
  ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  ctx.fillStyle='#fff';for(const [i,s] of stars.entries()){if(i%6)continue;const x=((s.p[0]+1)/2*width*1.3+turn*70+width*4)%(width*1.3),y=(s.p[1]+1)/2*height*.4;ctx.globalAlpha=s.alpha*(1-y/(height*.42));ctx.fillRect(x,y,1.5,1.5);}
  ctx.globalAlpha=1;
  const beat=ship.reduced?0:musicBeat(),sx=width*.28+Math.sin(turn)*width*.18,sy=height*.3,R=Math.min(width,height)*.07;
  for(const [k,a] of [[4.6+beat*.5,.10],[2.8+beat*.3,.16],[1.6,.28],[1,1]])oval(ctx,sx,sy,R*k,R*k,'rgba(255,238,205,'+a+')');
  boulderMoon(width*.78+Math.sin(turn+1)*width*.1,height*.16,R*.5);
}
function boulderMoon(x,y,r){ctx.save();ctx.translate(x,y);ctx.rotate(.5);ctx.drawImage(rocks()[0],-r*1.2,-r,r*2.4,r*2);ctx.restore();}
function surfaceFrame(time){
  const w=walk.world,t=time/1000,turn=walk.x/GLOBE;
  const s=clamp(Math.min(width/325,height/460),.8,1.8),cx=width/2,base=height*(height<500?.60:.585);
  surfaceSky(time,turn);
  const lift=walk.phase==='walk'?walk.cam*.82:walk.world.height(walk.pad)*.82,cy=base+(GLOBE+lift)*s;
  const spot=(x,alt)=>{const a=arc(x,walk.x)/GLOBE,r=(GLOBE+alt)*s;return [cx+Math.sin(a)*r,cy-Math.cos(a)*r,a];};
  const place=(x,alt,draw)=>{const [px,py,a]=spot(x,alt);if(Math.abs(a)>1.75||px<-150*s||px>width+150*s)return;ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.scale(s,s);draw(ctx,t);ctx.restore();};
  // Hazy hills behind, turning more slowly.
  for(const [k,alt,colour] of w.hills||(walk.key==='moon'?[[.55,64,'#231d48'],[.75,34,'#383163']]:[[.5,96,'#a6476a'],[.72,52,'#8a3659']])){
    ctx.fillStyle=colour;ctx.beginPath();
    for(let a=-1.7;a<=1.7;a+=.03){const q=a+turn*k,h=alt+22*Math.sin(q*5)+13*Math.sin(q*11+1)+7*Math.sin(q*23),r=(GLOBE+h)*s;ctx.lineTo(cx+Math.sin(a)*r,cy-Math.cos(a)*r);}
    ctx.lineTo(cx,cy);ctx.fill();
  }
  const visible=o=>!o.when||o.when();
  const [caveA,caveB]=w.cave||[0,0],inCave=w.cave&&walk.phase==='walk'&&walk.x>caveA+6&&walk.x<caveB-6;
  walk.reveal=(walk.reveal||0)+((inCave?1:0)-(walk.reveal||0))*.12;
  if(w.cave){
    caveShape(spot,s,caveA+14,caveB-14,104,'#17112f');
    for(const [x,h,c] of [[1692,20,'#8ff0e4'],[1782,30,'#b98cff'],[1808,17,'#ff8fd2'],[1895,25,'#8ff0e4']])place(x,w.height(x),p=>{p.fillStyle=c;p.beginPath();p.moveTo(-5,2);p.lineTo(-2,-h);p.lineTo(5,2);p.fill();oval(p,0,-h*.5,h*.9,h*.9,'rgba(160,230,255,.10)');});
  }
  drawGround(spot,s,cx,cy,w);
  w.under?.(spot,s,t);
  for(const [x,wide,alt] of w.ledges)place(x,alt,p=>{
    if(w.ledge){w.ledge(p,wide,alt);return;}
    p.fillStyle=w.ground[2];p.beginPath();p.moveTo(-wide/2,0);p.quadraticCurveTo(-wide*.36,17,0,21);p.quadraticCurveTo(wide*.36,17,wide/2,0);p.fill();
    box(p,-wide/2-2,-2,wide+4,9,4.5,w.ground[1]);box(p,-wide/2,-2.5,wide,3.6,1.8,w.rim);
  });
  for(const o of walk.things)if(!o.front&&visible(o)&&o.draw)place(o.x,thingAlt(o),(p,q)=>o.draw(p,q));
  for(const b of walk.bits)place(b.x,b.alt,p=>sparkle(p,0,-Math.sin(t*3+b.x)*2,t+b.x));
  areaDraw(place,t,spot);swimDraw(place,t);
  const dropping=walk.phase==='walk'&&walk.drop!==null&&walk.t-walk.drop<2.2;
  const onPad=walk.phase==='walk'?(dropping?(1-(walk.t-walk.drop)/2.2)**2:0):walk.phase==='landing'?Math.max(0,1-walk.t/(ship.reduced?1.1:2.2))**2:Math.min(1,walk.t/(ship.reduced?.95:1.9))**2.2;
  const P=walk.pad,rise=onPad*460,[sx,sy,sa]=spot(P,w.height(P)+rise+24);
  if(Math.abs(sa)<1.6){
    const firing=(walk.phase!=='walk'||dropping)&&onPad<1&&!(walk.phase==='landing'&&walk.t>2.1)&&!(dropping&&walk.t-walk.drop>2.05);
    place(P,w.height(P),p=>{box(p,-34,-2,68,4,2,'#5a5f80');for(const x of [-30,30])oval(p,x,-3,2.6,2.6,Math.sin(t*5+x)>0?'#ffd35c':'#7b5a3a');for(const x of [-13,13])if(!rise)line(p,[[x,-12],[x*1.5,-2]],2.6,'#9bb0bc');});
    if(firing&&rise<90)place(P,w.height(P),p=>{for(let i=0;i<7;i++){const k=(t*1.8+i/7)%1;oval(p,(i-3)*14*(1+k),-4-k*6,8*(1-k)+3,5*(1-k)+2,w.dustColour+'66');}});
    frameShip(time,{x:sx,y:sy,size:66*s,tilt:sa,power:firing?.9:0});
  }
  if(walk.phase==='walk'){
    drawPack(place,t,spot);
    walk.scale=s;walk.youAt=spot(walk.x,walk.y+20);
    place(walk.x,walk.y,p=>drawPlayer(p,t));
  }
  w.over?.(spot,s,t);
  for(const o of walk.things){
    if(o.front&&visible(o))place(o.x,w.height(o.x),o.draw);
    if(o.cover)place(o.x,w.height(o.x),o.cover);
  }
  // Boulders and crates stay put once their dog has gone.
  if(w.cave&&walk.reveal<.98){ctx.globalAlpha=1-walk.reveal;caveShape(spot,s,caveA,caveB,132,null,w);ctx.globalAlpha=1;}
  for(const o of walk.things)if(o.mark&&visible(o)&&o.mark()&&!walk.busy)place(o.x,thingAlt(o)+58+Math.sin(t*4)*2.5,p=>{oval(p,0,-7,8,8,'#ffd35c');box(p,-1.5,-12,3,6.5,1.2,'#4a2b10');oval(p,0,-3.2,1.6,1.6,'#4a2b10');});
  for(const q of walk.floats){
    const age=(walk.t-q.born)/(q.life||1.1);
    if(q.puff)place(q.x+q.puff*(8+age*18),q.alt,p=>oval(p,0,-3-age*5,6*(1-age)+1,4*(1-age)+1,w.dustColour+'88'));
    else place(q.x,q.alt+age*16,p=>{p.globalAlpha=1-age;p.font='800 13px system-ui';p.textAlign='center';p.lineWidth=4;p.strokeStyle='#150d2c';p.strokeText(q.text,0,0);p.fillStyle='#fff3c8';p.fillText(q.text,0,0);p.textAlign='left';});
  }
  if(walk.key==='mars'&&!ship.reduced){
    ctx.strokeStyle='rgba(255,214,170,.35)';ctx.lineWidth=1.4;ctx.beginPath();
    for(let i=0;i<26;i++){const x=width*1.2-((i*97.3+time*(.10+i%5*.03)+walk.x*1.3)%(width*1.4)),y=(i*61.7%height)*.95+Math.sin(t*2+i)*7;ctx.moveTo(x,y);ctx.lineTo(x+13+i%4*6,y-2);}
    ctx.stroke();
  }
  const o=walk.phase==='walk'&&!walk.busy&&!talking?nearestThing():null;
  const label=o?o.label:'';
  if($('walkAct').textContent!==label)$('walkAct').textContent=label;
  $('walkAct').classList.toggle('ready',!!o);
  areaHud();
  if(walk.flash>0){ctx.fillStyle='rgba(255,255,255,'+walk.flash*(ship.reduced?.3:.9)+')';ctx.fillRect(0,0,width,height);}
  const here=DOGS.filter(d=>d.home===w.name),found=here.filter(d=>ship.dogs.includes(d.id)).length;
  setText('walkName',w.name+(AREA_THEMES[walk.key]?' · '+areaLabel():''));setText('walkSub','Dogs '+found+' of '+here.length+(SIGHTS[walk.key]?.length?(walk.key==='earth'?' · Wonders ':' · Sights ')+sightsFound(walk.key)+' of '+SIGHTS[walk.key].length:'')+' · Stars '+(walk.total-walk.bits.length)+' of '+walk.total);
  const main=nextStep(currentMission()),side=sideLine();setText('walkMission',main?'Mission: '+stepText(main):'');setText('walkQuest',side?'★ Side quest: '+side:'');$('walkQuest').hidden=!side;
}
function caveShape(spot,s,a,b,high,flat,w){
  // The rock hump over the cave. With no flat colour it is the front wall, lit like the ground.
  const h=WALKS.moon.height,n=40;ctx.beginPath();
  for(let i=0;i<=n;i++){const k=i/n,x=a+(b-a)*k,e=Math.sin(Math.PI*k)**.42,[px,py]=spot(x,h(x)+e*high+(flat?0:6*Math.sin(k*19)+4*Math.sin(k*31)));i?ctx.lineTo(px,py):ctx.moveTo(px,py);}
  for(let i=n;i>=0;i--){const x=a+(b-a)*i/n,[px,py]=spot(x,h(x)-6);ctx.lineTo(px,py);}
  ctx.closePath();
  if(flat){ctx.fillStyle=flat;ctx.fill();return;}
  const [,top]=spot((a+b)/2,high+h((a+b)/2)),[,foot]=spot((a+b)/2,0),g=ctx.createLinearGradient(0,top,0,foot);
  g.addColorStop(0,w.ground[0]);g.addColorStop(.5,w.ground[1]);g.addColorStop(1,'#4c4674');ctx.fillStyle=g;ctx.fill();
  const alpha=ctx.globalAlpha;
  for(const [x,dir] of [[a+34,1],[b-34,-1]]){const [px,py,q]=spot(x,h(x));ctx.save();ctx.translate(px,py);ctx.rotate(q);ctx.scale(s,s);ctx.globalAlpha=alpha;ctx.fillStyle='#17112f';ctx.beginPath();ctx.ellipse(0,0,21,54,0,Math.PI,0);ctx.fill();oval(ctx,dir*9,-13,2,2,'rgba(140,255,230,.5)');ctx.restore();}
}
const GROUND_MARKS=Array.from({length:350},(_,i)=>({x:(i*137.5)%LAP,deep:14+(i*53)%150,r:3+(i*29)%13}));
function drawGround(spot,s,cx,cy,w){
  const g=ctx.createRadialGradient(cx,cy,(GLOBE-190)*s,cx,cy,(GLOBE+90)*s);
  g.addColorStop(0,w.ground[2]);g.addColorStop(.62,w.ground[1]);g.addColorStop(1,w.ground[0]);
  const from=walk.x-1.75*GLOBE;ctx.beginPath();
  for(let d=0;d<=3.5*GLOBE;d+=5){const x=from+d,[px,py]=spot(x,w.height(x));d?ctx.lineTo(px,py):ctx.moveTo(px,py);}
  ctx.strokeStyle=w.rim;ctx.lineWidth=5*s;ctx.lineJoin='round';ctx.stroke();
  ctx.lineTo(cx,cy+GLOBE*s);ctx.closePath();ctx.fillStyle=g;ctx.fill();
  if(!w.puff)for(const m of GROUND_MARKS){
    const h=w.height(m.x),[x,y,a]=spot(m.x,h-m.deep);if(Math.abs(a)>1.5||x<-30||x>width+30||y>height+30)continue;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);oval(ctx,0,0,m.r*s*1.5,m.r*s*.8,'rgba(25,10,50,.17)');oval(ctx,0,m.r*s*.22,m.r*s*1.3,m.r*s*.6,'rgba(255,240,255,.07)');ctx.restore();
  }
}
