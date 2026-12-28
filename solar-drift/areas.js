/* Solar Drift: every world is five areas long. The first is the hand-made one around the landing pad;
   the other four are built here from each world's theme, with races, ring dashes, dig spots,
   lost things to return, bounce pads, ledges and stars. Also: your dog pack, and surprises on the ground. */
'use strict';
const JOB_POINTS=50, DELIVERY_POINTS=150;

/* ---------------- your pack ---------------- */
const packDogs=()=>(ship.pack||[]).filter(id=>ship.dogs.includes(id));
function drawPack(place,t,spot){
  if(walk.carrying&&!packDogs().includes(walk.carrying))walk.carrying=null;
  const pack=packDogs().filter(id=>id!==walk.carrying),tail=walk.trail;walk.dogAt={};if(!pack.length||!tail.length)return;
  const w=walk.world,moving=walk.run>.25||!walk.grounded,zoom=walk.zoom&&walk.t<walk.zoom;walk.dogs??={};
  pack.forEach((id,i)=>{
    let q;
    if(zoom){const a=walk.t*3.2+i*tau/pack.length,r=46+(i%3)*18,x=((walk.x+Math.cos(a)*r)%LAP+LAP)%LAP;q={x,y:footing(x,walk.y+30),dir:Math.sin(a)>0?-1:1,air:false,run:1};}
    else{
      const p=tail[Math.max(0,tail.length-1-(12+i*11))],gap=30+i*24;
      q=!moving&&Math.abs(arc(p.x,walk.x))<gap-8?{x:((walk.x-walk.dir*gap)%LAP+LAP)%LAP,dir:walk.dir,air:false}:{...p};
      q.y=q.y??footing(q.x,walk.y+12);q.run=moving?1:0;
    }
    // Dogs paddle in water and hop over lava.
    const sea=waterAt(q.x);let swim=false;
    if(sea&&sea.kind!=='lava'&&w.height(q.x)<sea.top-8){q.y=sea.top-6+Math.sin(t*4+i)*1.2;q.run=1;swim=true;}
    else if(sea&&sea.kind==='lava')q.y=Math.max(q.y,sea.top+Math.abs(Math.sin(t*6+i))*16);
    const d=walk.dogs[id]??={x:q.x,y:q.y};
    if(d.x===undefined){d.x=q.x;d.y=q.y;}
    d.x=Math.abs(arc(q.x,d.x))>160?q.x:((d.x+arc(q.x,d.x)*(zoom?.3:.16))%LAP+LAP)%LAP;
    d.y+=(q.y-d.y)*.22;
    const k=d.jump?(walk.t-d.jump)/.55:1,leap=k<1?Math.sin(k*Math.PI)*28:0;if(k>=1)d.jump=null;
    const y=Math.max(d.y,w.height(d.x))+leap;
    place(d.x,y,p=>{drawDog(p,id,{t:t+i*.37,dir:q.dir,run:q.run,air:(q.air&&moving)||leap>4?1:0});if(swim){p.strokeStyle='rgba(255,255,255,.5)';p.lineWidth=1.4;p.beginPath();p.ellipse(0,-6,14,2.4,0,0,tau);p.stroke();}});
    const at=spot(d.x,y+12);walk.dogAt[id]=[at[0],at[1]];
  });
}

/* ---------------- themes ---------------- */
// names: the landing area, then the four new ones. pad: what throws you up. lost: things people lose.
const AREA_THEMES={
  moon:{names:['Landing Site','Crater Row','The Grey Sea','Moonbeam Ridge','Far Side Flats'],rock:['#c8c4d8','#5a5478'],glow:'#b98cff',pad:'pad',
    lines:[['Footprints here can last millions of years.','There’s no wind to blow them away.'],['I’m training for the Moon Olympics.','Event one: the Very Long Jump.'],['Earth looks so small from here.','I can cover it with my thumb.']],
    finds:['A golf ball. Somebody hit it really far.','A rock shaped like a potato.','A tiny flag that says “I was here first.”'],lost:['my lucky sock','my space spoon']},
  mars:{names:['Landing Site','Dust Devil Alley','Rusty Canyon','Blueberry Fields','Ice Cap Edge'],rock:['#d8794d','#6a2a1e'],glow:'#ffb47a',pad:'pad',
    lines:[['Sunsets on Mars are blue.','Look it up. Weird, right?'],['The dust gets everywhere.','I found some in my sandwich. Inside the bread.'],['Mars has the biggest volcano in the solar system.','I climbed it once. Took a week. Hated it.']],
    finds:['A rover wheel. Somebody’s going to be annoyed.','A tiny round pebble. Scientists call these “blueberries”.','A noodle. Still spicy.'],lost:['my red sunglasses','my rock hammer']},
  earth:{names:['Home Town','Lavender Hills','The Big Savanna','Coral Coast','Northern Lights Bay'],rock:['#a89c8c','#4a4038'],glow:'#7ddc93',pad:'pad',
    lines:[['Have you tried pizza? Earth’s best idea.','Tied with dogs.'],['I saw a rocket go up yesterday.','Was that you? You owe me new eyebrows.'],['Earth has more trees than there are stars in the Milky Way.','Scientists counted. Well, guessed. Carefully.']],
    finds:['A pirate coin! Probably chocolate.','A dinosaur toy. Or a very small real one.','A message in a bottle. It says “hi”.'],lost:['my kite','my grandma’s glasses']},
  sun:{names:['Solar Station','Flare Fields','Sunspot Swamp','The Corona Rim','Plasma Falls'],rock:['#ffb040','#a8300a'],glow:'#fff0a0',pad:'flare',
    lines:[['It’s a dry heat.','Five and a half thousand degrees dry.'],['I tried to fry an egg here.','The egg became a star.'],['Don’t look at the Sun.','Oh. Right. We’re standing on it.']],
    finds:['A melted spoon.','Sunglasses. Lots of sunglasses.','A fire-proof teddy bear. Toasty.'],lost:['my heat-proof hat','my ice pop (well, it was)']},
  mercury:{names:['Landing Site','Scorch Plains','Shadow Crater','Wrinkle Cliffs','Twilight Strip'],rock:['#b9ada3','#4c4046'],glow:'#cfeaff',pad:'pad',
    lines:[['A year here is just 88 days.','I’ve had four birthdays this year.'],['Mercury has almost no air.','So nobody can hear you sing. Perfect.'],['Mercury is shrinking. Slowly.','I feel the same way about my socks.']],
    finds:['A space rock with a smiley face.','A very crispy cookie.','A lost thermometer. It says HOT.'],lost:['my sun hat','my cool box']},
  venus:{names:['Landing Site','Lava Lanes','Acid Cloud Hills','Pancake Plains','Backward Valley'],rock:['#d8884a','#6a3020'],glow:'#ffd27a',pad:'vent',
    lines:[['Venus is named after a goddess of love.','I love it. It does not love me.'],['The clouds up there are acid.','Don’t lick them. Trust me.'],['Venus spins so slowly.','I’ve been waiting for Tuesday for months.']],
    finds:['A Soviet bolt from an old lander.','A volcanic glass marble.','A melted umbrella.'],lost:['my fridge suit','my snow globe']},
  ceres:{names:['Landing Site','Salt Flats','Belt Lookout','Ice Volcano Foot','The Dawn Trail'],rock:['#a8a0a0','#4a4448'],glow:'#ffffff',pad:'pad',
    lines:[['Ceres is mostly rock and ice.','Like a slushie you can’t drink.'],['The asteroid belt is mostly empty space.','Great for parking.'],['Salt everywhere. I brought chips.','Best picnic ever.']],
    finds:['A salt crystal the size of your fist.','An old asteroid miner’s helmet.','A pebble that might be older than the Sun’s planets.'],lost:['my salt shaker','my telescope cap']},
  io:{names:['Landing Site','Sulfur Flats','Plume Valley','Lava Lake Shore','Jupiter View'],rock:['#f0c840','#a85a1a'],glow:'#fff0a0',pad:'vent',
    lines:[['Io is covered in sulfur. Smells like eggs.','I can’t smell anything anymore. Bonus.'],['A volcano went off right behind me.','I didn’t even spill my tea.'],['Io goes round Jupiter in under two days.','Dizzy yet?']],
    finds:['A yellow crystal of sulfur.','A cooled-off lava bubble.','A peg for your nose. Smart.'],lost:['my nose peg','my lava-proof boots']},
  europa:{names:['Landing Site','Crackle Ice','The Long Lines','Geyser Gardens','Deep Hole'],rock:['#e8eef6','#8a98b0'],glow:'#bfe6ff',pad:'geyser',
    lines:[['Somewhere under here there might be fish.','Space fish. Imagine.'],['The ice creaks at night.','Jupiter squeezes it.'],['Skating is great here.','Stopping is not.']],
    finds:['An ice cube. A really old one.','A frozen fish-shaped bubble.','A fishing hook. Hmm.'],lost:['my ice skates','my fishing hat']},
  ganymede:{names:['Landing Site','Groove Road','Bright Plains','Aurora Hill','Dark Region'],rock:['#b0a292','#4a3e36'],glow:'#7dffe0',pad:'pad',
    lines:[['Ganymede has its own magnetic field.','My compass spins like a top.'],['Under the ice there’s salty water.','Same as Europa. We don’t talk about Europa.'],['The auroras dance at night.','I dance too. Badly.']],
    finds:['A magnet. It wants to go home.','A groovy stone.','A glowing green pebble.'],lost:['my compass','my disco ball']},
  callisto:{names:['Landing Site','Ring Ridge','Crater Town','The Old Plains','Valhalla Rim'],rock:['#5a5048','#1e1a20'],glow:'#b98cff',pad:'pad',
    lines:[['Nothing changes here.','I put my keys down in 1987. Still there.'],['Count the craters.','I got to 3,000 and fell asleep.'],['It’s so dark.','Great for stargazing. Terrible for finding your car.']],
    finds:['A very, very old rock.','A crater-shaped cookie.','Someone’s car keys. From 1987.'],lost:['my night light','my crater map']},
  enceladus:{names:['Landing Site','Snow Fields','Tiger Stripe Trail','Plume Peak','The E Ring View'],rock:['#e6f4ff','#9fb8cc'],glow:'#dff4ff',pad:'geyser',
    lines:[['The snow here fell from geysers.','Fresh powder, every day.'],['There’s an ocean under us.','Saltier than chips.'],['Saturn is right there!','I wave at it every morning.']],
    finds:['A perfect snowflake. It’s huge here.','A frozen spray droplet.','A tiny ice crown.'],lost:['my snow goggles','my mittens']},
  titan:{names:['Landing Site','Dune Sea','Methane Marsh','Orange Haze Hills','Lake Shore'],rock:['#a8703a','#4a2a1a'],glow:'#ffd35c',pad:'pad',
    lines:[['The air here is thick like soup.','Orange soup. Nobody ordered.'],['Rivers here are full of methane.','Don’t go swimming. Or do. No, don’t.'],['Titan is bigger than Mercury.','But it’s a moon. Confusing.']],
    finds:['A piece of the Huygens parachute. Probably.','A methane snowball.','An orange-tinted marble.'],lost:['my umbrella','my rubber duck']},
  pluto:{names:['Landing Site','Nitrogen Glacier','Ice Mountain Pass','Heart Edge','Charon View'],rock:['#e8d6c4','#a88a74'],glow:'#fff4ea',pad:'pad',
    lines:[['Pluto is smaller than our Moon.','Big heart though.'],['It snows red stuff here sometimes.','Tastes like nothing. I tried.'],['Sunlight takes over 5 hours to get here.','So it’s always a bit late.']],
    finds:['A heart-shaped ice chunk.','A frozen nitrogen crystal.','A tiny sign that says “planet”.'],lost:['my scarf','my heart-shaped locket']},
  jupiter:{names:['Cloud Deck','Red Spot Rim','Lightning Alley','The Belt Bands','Polar Swirls'],glow:'#ffd35c',pad:'updraft',
    lines:[['I’ve been floating here for years.','Still haven’t touched the bottom.'],['Jupiter spins really fast.','A day here is about 10 hours.'],['Watch the lightning!','Ooh. Aah. Ow.']],
    finds:['A cloud in a jar.','A swirly marble that looks like Jupiter.','A floaty balloon.'],lost:['my balloon','my cloud shoes']},
  saturn:{names:['Cloud Deck','Ring Shadow','Hexagon Run','Golden Haze','Moonrise Point'],glow:'#e8c070',pad:'updraft',
    lines:[['The rings are made of ice and rock.','Some pieces are as big as houses.'],['Saturn has loads of moons.','I named one Steve.'],['It would float in a bath.','A very, very big bath.']],
    finds:['A chunk of ring ice.','A golden cloud puff.','A rubber ring. Fitting.'],lost:['my hula hoop','my bath plug']},
  uranus:{names:['Cloud Deck','Sideways Slope','Diamond Drift','Cyan Mist','Pole Lookout'],glow:'#9fe6ea',pad:'updraft',
    lines:[['Uranus rolls around the Sun on its side.','I stand sideways to fit in.'],['It’s so cold here.','My breath freezes into tiny diamonds. Kidding.'],['Uranus has rings too.','Dark ones. Very fashionable.']],
    finds:['A tiny diamond! Maybe.','A cold cloud cube.','A sideways hat.'],lost:['my diamond ring','my earmuffs']},
  neptune:{names:['Cloud Deck','Storm Alley','Dark Spot Edge','Wind Tunnel','Deep Blue'],glow:'#8ab0ff',pad:'updraft',
    lines:[['Hold onto something!','Oh no. There’s nothing to hold.'],['Neptune is the windiest planet.','My hair has never been the same.'],['It’s really far from the Sun.','Noon looks like bedtime.']],
    finds:['A blue cloud puff.','A kite. Of course.','A weather vane spinning like crazy.'],lost:['my kite','my wind chime']}
};
const GENERIC_LINES=[['Nice day for a walk.','Is it day? I can never tell.'],['You’ve got a lot of dogs.','I respect that.'],['I heard there’s treasure buried round here.','Look for an X.'],['Race you! No, wait, I’m tired.','Maybe later.']];
const areaOf=x=>Math.floor((((x%LAP)+LAP)%LAP)/BASE_LAP);
function areaLabel(){return walk&&AREA_THEMES[walk.key]?AREA_THEMES[walk.key].names[areaOf(walk.x)]:'';}

/* ---------------- drawings ---------------- */
function bouncePad(p,t,c){box(p,-18,-5,36,5,2,'#5a5f80');const k=Math.abs(Math.sin(t*4));line(p,[[-8,-5],[-4,-9-k*2],[-8,-12-k*3]],2,'#c8ccd8');line(p,[[8,-5],[4,-9-k*2],[8,-12-k*3]],2,'#c8ccd8');box(p,-20,-16-k*3,40,5,2.5,c);for(const x of [-10,0,10])oval(p,x,-14-k*3,1.6,1.6,'#ffffff');}
function launchArt(kind,th,w){
  if(kind==='geyser')return (p,t)=>geyser(p,t);
  if(kind==='updraft')return (p,t)=>updraft(p,t,'#ffffff');
  if(kind==='flare')return flareJet;
  if(kind==='vent')return (p,t)=>vent(p,t,th.rock[1],'#fff4c0',90);
  return (p,t)=>bouncePad(p,t,th.glow);
}
function xMark(p,t,done,c){if(done){oval(p,0,-1,16,4,'#1a1220');oval(p,0,-2,11,2.5,'#2e2440');return;}line(p,[[-9,-9],[9,1]],4,'#ff4a3a');line(p,[[9,-9],[-9,1]],4,'#ff4a3a');line(p,[[0,0],[0,-22]],1.6,'#a9794d');box(p,-1,-30,12,8,1,c);}
function lostThing(p,t,c){box(p,-9,-16+Math.sin(t*3),18,14,3,c);box(p,-1.5,-16+Math.sin(t*3),3,14,0,'#ffffff');box(p,-9,-10+Math.sin(t*3),18,3,0,'#ffffff');sparkle(p,12,-24,t);}
function ring(p,t,got){if(got)return;p.strokeStyle='#ffd35c';p.lineWidth=4;p.beginPath();p.ellipse(0,0,7,19,0,0,tau);p.stroke();p.strokeStyle='rgba(255,255,255,.7)';p.lineWidth=1.4;p.beginPath();p.ellipse(0,0,7,19,0,-1.4,.2);p.stroke();}
function finishFlag(p,t){line(p,[[0,0],[0,-46]],2,'#e8ecf6');for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(p,i*7,-46+j*7+Math.sin(t*4+i)*.8,7,7,0,(i+j)%2?'#ffffff':'#1a1220');}
function ringSign(p){line(p,[[0,0],[0,-18]],3,'#a9794d');box(p,-14,-34,28,17,3,'#4f7cff');p.strokeStyle='#ffd35c';p.lineWidth=2.4;p.beginPath();p.ellipse(0,-25.5,3.5,6,0,0,tau);p.stroke();}
function ufo(p,t,beam){if(beam){p.fillStyle='rgba(180,255,220,.18)';p.beginPath();p.moveTo(-10,0);p.lineTo(-34,120);p.lineTo(34,120);p.lineTo(10,0);p.fill();}
  oval(p,0,-6,13,9,'rgba(170,240,255,.8)');oval(p,0,0,32,8,'#9aa4c0');oval(p,0,-2,30,4,'#c8d0e8');for(let i=0;i<5;i++)oval(p,-20+i*10,2,2.2,2.2,Math.sin(t*6+i)>0?'#ffd35c':'#ff6f91');}
function fallenStar(p,t){const g=.5+.5*Math.sin(t*5);oval(p,0,-10,20+g*6,20+g*6,'rgba(255,240,160,'+(.18+g*.1)+')');sparkle(p,0,-10,t);oval(p,0,-1,12,3,'rgba(80,60,30,.35)');}

/* ---------------- building the four new areas ---------------- */
const seeded=s=>()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};
const keySeed=key=>[...key].reduce((a,c)=>a*31+c.charCodeAt(0),7)%100000+1;
const AREA_PLAN={};
// Worlds with ponds in some of their new areas, and what's in them.
const POND={earth:{areas:[1,2,3,4],colour:'rgba(38,150,225,',kind:'water'},titan:{areas:[1,2,3,4],colour:'rgba(40,28,22,',kind:'water'},
  europa:{areas:[2,4],colour:'rgba(40,110,190,',kind:'water'},enceladus:{areas:[1,3],colour:'rgba(60,130,210,',kind:'water'},io:{areas:[2],colour:'rgba(255,90,30,',kind:'lava'}};
function planAreas(key){
  const w=WALKS[key],th=AREA_THEMES[key],maxH=w.jump*w.jump/(2*w.gravity),rand=seeded(keySeed(key)),plan=[];
  const launch=Math.sqrt(2*w.gravity*235),peak=launch*launch/(2*w.gravity);
  for(let r=1;r<AREAS;r++){
    const b=r*BASE_LAP;
    plan.push({r,b,
      terrain:[['bump',b+830,200+rand()*90,22+rand()*44],['pit',b+1460,150+rand()*40,30+rand()*22],POND[key]?.areas.includes(r)?['pool',b+2230,230,46]:['bump',b+2230,170+rand()*70,16+rand()*34]],
      ledges:[[b+1620,48,Math.round(maxH*.52)],[b+1700,48,Math.round(maxH*.9)]],
      bits:[[b+330,5,40],[b+1050,6,Math.round(peak*.78)],[b+1700,5,Math.round(maxH*.9)+40],[b+2470,4,40]],
      seeds:[1000+keySeed(key)%500+r*7,1300+keySeed(key)%500+r*7,1600+keySeed(key)%500+r*7,1900+keySeed(key)%500+r*7],launch});
  }
  AREA_PLAN[key]=plan;
  const base=w.height;
  w.height=x=>{const r=areaOf(x);if(!r)return base(x);let y=base(x);for(const [kind,c,wide,h] of plan[r-1].terrain)y+=kind==='bump'?bump(x,c,wide,h):kind==='pool'?-bump(x,c,wide,h):pit(x,c,wide,h);return y;};
  // Ponds you can swim in.
  if(POND[key])w.pools=[...(w.pools||[]),...plan.flatMap(a=>a.terrain.filter(f=>f[0]==='pool').map(f=>[f[1],f[2],f[3],POND[key].colour,POND[key].kind]))];
  w.ledges=[...w.ledges,...plan.flatMap(a=>a.ledges)];
  w.bits=[...w.bits,...plan.flatMap(a=>a.bits)];
}
function areaThings(key){
  const th=AREA_THEMES[key],w=WALKS[key],plan=AREA_PLAN[key];if(!plan)return [];
  const rock=th.rock?p=>boulder(p,40,28,th.rock[0],th.rock[1]):p=>cloudPuff(p,w.puff,26);
  const glow=th.rock?p=>crystals(p,th.glow):(p,t)=>{cloudPuff(p,w.puff,20);sparkle(p,0,-26,t);};
  const lines=i=>[...th.lines,...GENERIC_LINES].filter((_,k)=>k%2===i%2);
  const list=[];
  for(const a of plan){
    const {r,b}=a,name=th.names[r],next=r%(AREAS-1)+1,id=s=>key+':'+r+':'+s;
    list.push(signpost(b+120,name,'Area '+(r+1)+' of '+AREAS+' on '+w.name+'. Races, a ring dash, buried treasure and someone who lost something.'));
    list.push(deco(b+300,rock),deco(b+560,glow),deco(b+930,rock),deco(b+1340,glow),deco(b+2150,rock));
    list.push(local(b+470,a.seeds[0],lines(r)));
    list.push(local(b+760,a.seeds[1],lines(r+1)));
    list.push(racer(b+650,a.seeds[2],id('race'),name));
    list.push({x:b+1270,front:true,when:()=>walk.challenge?.id===id('race'),draw:finishFlag});
    list.push(launcher(b+1050,a.launch,launchArt(th.pad,th,w)));
    list.push(digSpot(b+1460,id('dig'),th.finds[(r-1)%th.finds.length],th.glow));
    list.push(ringDash(b+1830,id('rings')));
    // The owner is here; the thing they lost is in the next area along.
    const thing=th.lost[(r-1)%th.lost.length];
    list.push(owner(b+2420,a.seeds[3],id('lost'),thing,th.names[next]));
    const prev=r===1?AREAS-1:r-1,prevThing=th.lost[(prev-1)%th.lost.length];
    list.push(lostItem(b+990,key+':'+prev+':lost',prevThing,th.names[prev],th.glow));
  }
  return list;
}

/* ---------------- jobs ---------------- */
function completeJob(id,title){
  if(ship.jobs.includes(id))return false;
  ship.jobs.push(id);save();sound('scan');
  banners.push({small:'Job done',big:title,foot:'+'+JOB_POINTS+' points'});mission();return true;
}
const jobDone=id=>ship.jobs.includes(id);
function floatText(text,alt=46){walk.floats.push({x:walk.x,alt:walk.y+alt,text,born:walk.t,life:1.6});}
function racer(x,seed,job,area){
  const o=local(x,seed,[]);o.home=x;o.label='Race';o.job=job;o.mark=()=>!jobDone(job);
  o.act=async()=>{
    if(walk.challenge)return;
    const pick=await talk(seed,jobDone(job)?['Rematch? I’ve been practising.','Run to my flag before I do!']:['Race you to my flag!','First one there wins. Ready?'],['Go!','Not now']);
    if(pick!==0)return;
    o.x=o.home;walk.x=((o.home-24)%LAP+LAP)%LAP;walk.y=footing(walk.x,walk.y+40);walk.vx=0;walk.dir=1;walk.trail=[];
    walk.challenge={id:job,kind:'race',start:walk.t+3,racer:o,to:o.home+620,speed:RUN_SPEED*.8,title:'Beat the racer in '+area};walk.busy=true;
  };
  return o;
}
function ringDash(x,job){
  return {x,label:'Ring dash',draw:ringSign,mark:()=>!jobDone(job),async act(){
    if(walk.challenge)return;
    const pick=await talk('Ring dash',['Fly through all 6 rings in 12 seconds.','Some are up high. Jump!'],['Start','Not now']);
    if(pick!==0)return;
    const lift=[22,62,22,92,44,22];
    walk.challenge={id:job,kind:'rings',ends:walk.t+12,title:'Ring dash',rings:lift.map((h,i)=>{const rx=x+70+i*88;return {x:rx,alt:WALKS[walk.key].height(rx)+h,got:false};})};
  }};
}
function digSpot(x,job,find,c){
  return {x,label:'Dig',mark:()=>!jobDone(job),draw(p,t){xMark(p,t,jobDone(job),c);},async act(){
    if(jobDone(job)){floatText('Just a hole now.');return;}
    sound('jump');for(let i=0;i<4;i++)puff(walk.x+(i-1.5)*8,walk.y);
    await talk('You dug something up!',[find]);completeJob(job,'Buried treasure');
  }};
}
function owner(x,seed,job,thing,where){
  const o=local(x,seed,[]);o.mark=()=>!jobDone(job);
  o.act=async()=>{
    if(jobDone(job)){await talk(seed,['You found '+thing+'!','Best day ever. Thank you!']);return;}
    if(ship.carry.includes(job)){ship.carry=ship.carry.filter(c=>c!==job);save();await talk(seed,['That’s '+thing+'! Where was it?','You’re a hero. Here, take these points.']);completeJob(job,'Lost and found');return;}
    await talk(seed,['Oh no, oh no. I lost '+thing+'!','I think I left it over in '+where+'.','Could you bring it back?']);
  };
  return o;
}
function lostItem(x,job,thing,home,c){
  return {x,label:'Grab',when:()=>!jobDone(job)&&!ship.carry.includes(job),draw(p,t){lostThing(p,t,c);},async act(){
    ship.carry.push(job);save();sound('shield');
    await talk('Found something',['This looks like '+thing.replace(/^my /,'somebody’s ')+'.','Someone back in '+home+' must be missing it.']);
  }};
}

/* ---------------- surprises on the ground ---------------- */
function surfaceEvent(){
  const options=['star','meteors','ufo'];if(packDogs().length>1)options.push('zoomies');
  const pick=options.filter(k=>k!==walk.lastEvent);const kind=pick[Math.floor(Math.random()*pick.length)];walk.lastEvent=kind;
  if(kind==='star'){
    const x=((walk.x+walk.dir*250)%LAP+LAP)%LAP,o={x,temp:true,label:'Grab',draw:fallenStar,act:async()=>{walk.things=walk.things.filter(q=>q!==o);sound('star',9);floatText('Shooting star! +'+addBonus(25));}};
    walk.things.push(o);walk.streak={x,born:walk.t};banners.push({small:'Look!',big:'A shooting star landed',foot:'Over that way'});
    setTimeout(()=>{if(walk)walk.things=walk.things.filter(q=>q!==o);},45000);
  }else if(kind==='meteors'){
    walk.meteors={until:walk.t+9,next:walk.t+.5,rocks:[],hits:0};banners.push({small:'Watch out!',big:'Meteor shower',foot:'Dodge the rocks'});
  }else if(kind==='ufo'){
    const x=((walk.x+walk.dir*190)%LAP+LAP)%LAP,seed=2000+Math.floor(Math.random()*400);
    const o={x,temp:true,npc:true,label:'Wave',draw(p,t){drawAlien(p,localLook(seed),{t,dir:this.dir||1,talk:talking?.who===seed});},async act(){
      await talk(seed,['Excuse me! Are you a real astronaut?','Can we get a picture? Say “space cheese”!','*flash* Thanks! Here, have some stars.']);
      floatText('Tourist photo +'+addBonus(30));walk.ufo.leave=walk.t;walk.things=walk.things.filter(q=>q!==o);}};
    walk.things.push(o);walk.ufo={x,born:walk.t,leave:null,thing:o};
  }else{
    walk.zoom=walk.t+4.5;sound('bark',2);floatText('Zoomies!',60);
  }
}
function stepEvents(dt){
  if(walk.nextEvent===undefined)walk.nextEvent=walk.t+35+Math.random()*25;
  if(walk.phase==='walk'&&walk.t>walk.nextEvent&&!talking&&!walk.challenge&&!walk.meteors&&!walk.busy){surfaceEvent();walk.nextEvent=walk.t+55+Math.random()*35;}
  const m=walk.meteors;
  if(m){
    if(walk.t<m.until&&walk.t>m.next){m.next=walk.t+.42;const x=((walk.x+(Math.random()*380-150)+walk.vx*.8)%LAP+LAP)%LAP;m.rocks.push({x,alt:walk.world.height(x)+430,vy:-240-Math.random()*80,r:6+Math.random()*7});}
    for(const r of m.rocks){r.alt+=r.vy*dt;r.vy-=120*dt;
      if(!r.hit&&Math.abs(arc(r.x,walk.x))<16&&Math.abs(r.alt-(walk.y+20))<24){r.hit=true;m.hits++;walk.vy=210;walk.grounded=false;walk.boost=true;floatText('Bonk!');sound('hit');}
      if(r.alt<=walk.world.height(r.x)){r.dead=true;puff(r.x,walk.world.height(r.x));}}
    m.rocks=m.rocks.filter(r=>!r.dead);
    if(walk.t>m.until&&!m.rocks.length){walk.meteors=null;floatText((m.hits?m.hits+(m.hits===1?' bonk':' bonks'):'Not a scratch!')+' +'+addBonus(m.hits?10:40),60);}
  }
  if(walk.ufo&&walk.ufo.leave&&walk.t-walk.ufo.leave>3)walk.ufo=null;
  if(walk.ufo&&!walk.ufo.leave&&walk.t-walk.ufo.born>25){walk.ufo.leave=walk.t;walk.things=walk.things.filter(q=>q!==walk.ufo.thing);}
}

/* ---------------- challenges ---------------- */
function stepChallenge(dt){
  const c=walk.challenge;if(!c)return;
  if(c.kind==='race'){
    const o=c.racer;
    if(walk.t<c.start){o.x=o.home;o.dir=1;return;}
    walk.busy=false;o.dir=1;o.x=Math.min(c.to,o.home+c.speed*(walk.t-c.start));
    if(arc(walk.x,c.to)>-10){endChallenge(true);return;}
    if(o.x>=c.to)endChallenge(false,'The racer won! Try again.');
  }else{
    for(const g of c.rings)if(!g.got&&Math.abs(arc(g.x,walk.x))<14&&Math.abs(g.alt-(walk.y+20))<25){g.got=true;sound('star',c.rings.filter(q=>q.got).length+3);}
    if(c.rings.every(g=>g.got)){endChallenge(true);return;}
    if(walk.t>c.ends)endChallenge(false,'Out of time! '+c.rings.filter(g=>g.got).length+' of 6.');
  }
}
function endChallenge(won,why){
  const c=walk.challenge;walk.challenge=null;walk.busy=false;
  if(c.kind==='race')setTimeout(()=>{if(walk&&!walk.challenge)c.racer.x=c.racer.home;},2500);
  if(won){if(!completeJob(c.id,c.kind==='race'?'You won the race!':'Ring dash done!'))floatText(c.kind==='race'?'You won again!':'All six again!',60);}
  else{floatText(why,60);sound('hit');}
}

/* ---------------- drawing the extras ---------------- */
function areaDraw(place,t,spot){
  const c=walk.challenge,w=walk.world;
  if(c?.kind==='rings')for(const g of c.rings)if(!g.got)place(g.x,g.alt,p=>ring(p,t,false));
  if(walk.meteors)for(const r of walk.meteors.rocks)place(r.x,r.alt,p=>{oval(p,0,-12,r.r*1.7,r.r*1.7,'rgba(255,170,80,.25)');boulder(p,r.r*2,r.r*1.6,'#b8a090','#4a3a34');line(p,[[0,-r.r*1.6],[0,-r.r*1.6-24]],3,'rgba(255,200,120,.55)');});
  if(walk.streak){const k=(walk.t-walk.streak.born)/.9;if(k<1)place(walk.streak.x-(1-k)*260,w.height(walk.streak.x)+(1-k)*420,p=>{sparkle(p,0,0,t);line(p,[[0,0],[-40,-60]],3,'rgba(255,240,170,.7)');});else walk.streak=null;}
  if(walk.ufo){const u=walk.ufo,up=u.leave?(walk.t-u.leave)*160:Math.max(0,(1-(walk.t-u.born)/1.2))*300;place(u.x,w.height(u.x)+130+up+Math.sin(walk.t*2)*5,p=>ufo(p,t,!u.leave));}
}
function areaHud(){
  const c=walk.challenge;if(!c)return;
  let text;
  if(c.kind==='race')text=walk.t<c.start?String(Math.ceil(c.start-walk.t)):'Go! Go! Go!';
  else text=Math.max(0,Math.ceil(c.ends-walk.t))+' s · '+c.rings.filter(g=>g.got).length+' of 6';
  ctx.save();ctx.font='900 34px system-ui';ctx.textAlign='center';ctx.lineWidth=7;ctx.strokeStyle='#150d2c';const y=height*.24;
  ctx.strokeText(text,width/2,y);ctx.fillStyle='#ffe29a';ctx.fillText(text,width/2,y);ctx.restore();
}
function areaStep(dt){
  stepChallenge(dt);stepEvents(dt);
  if(ship.delivery&&ship.delivery.world===walk.key&&walk.phase==='walk'&&!talking){
    ship.delivery=null;ship.delivered++;save();sound('scan');
    banners.push({small:'Pizza delivered!',big:'Still warm. Ish.',foot:'+'+DELIVERY_POINTS+' points'});
  }
}

/* ---------------- hooks ---------------- */
for(const key of Object.keys(WALKS))if(AREA_THEMES[key])planAreas(key);
const handMadeThings=buildThings;
buildThings=key=>[...handMadeThings(key),...areaThings(key)];
// Lost things you're carrying and pizza deliveries show with the side quest.
const questLine=sideLine;
sideLine=function(){
  const parts=[questLine()].filter(Boolean);
  if(ship.delivery)parts.push('Deliver the pizza to '+WALKS[ship.delivery.world].name+'.');
  if(ship.carry.length)parts.push('Return the lost '+(ship.carry.length===1?'thing':'things')+' ('+ship.carry.length+').');
  return parts.join(' · ')||null;
};
const earlierExtras=extraPoints;
extraPoints=function(){
  const e=earlierExtras(),jobs=ship.jobs.length*JOB_POINTS,deliveries=ship.delivered*DELIVERY_POINTS;
  return {...e,jobs,deliveries,total:e.total+jobs+deliveries};
};
const JOB_COUNT=Object.values(AREA_PLAN).reduce((n,list)=>n+list.length*4,0);
