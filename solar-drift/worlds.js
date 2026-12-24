/* Solar Drift: every other world you can land on. Each one is built from a short description:
   ground colours, the shape of the land, its sky and weather, things to see and a hidden dog.
   Rocky worlds have ground. Gas giants have a cloud deck with floating islands and updrafts.
   The Sun has a glowing surface and flares that throw you up. */
'use strict';
const WORLD_SKIES={}, WORLD_THINGS={};
const stairs=(x,maxH,n=2)=>Array.from({length:n},(_,i)=>[x+i*80,48,Math.round(maxH*(.52+.4*i))]);

/* ---- things to draw ---- */
function flag(p,t,c='#ff5f8f'){line(p,[[0,0],[0,-38]],1.8,'#e8ecf6');p.fillStyle=c;p.beginPath();p.moveTo(0,-38);p.lineTo(17,-33+Math.sin(t*3)*1.2);p.lineTo(0,-27);p.fill();}
function telescope(p){for(const x of [-8,8,0])line(p,[[0,-18],[x,0]],2,'#5a5f80');p.save();p.translate(0,-20);p.rotate(-.5);box(p,-4,-16,8,24,3,'#dfe3f2');box(p,-5,-18,10,4,2,'#8f6bff');p.restore();}
function venera(p,t){box(p,-16,-8,32,8,3,'#8a8f9c');oval(p,0,-18,11,11,'#b8bcc8');for(const a of [-1,1])line(p,[[a*10,-16],[a*20,-30]],1.6,'#d8dbe6');line(p,[[0,-29],[0,-44]],1.4,'#d8dbe6');oval(p,0,-45,2.4,2.4,Math.sin(t*3)>0?'#ff4a3a':'#5a2a2a');}
function huygens(p,t){p.fillStyle='#d8c8a8';p.beginPath();p.ellipse(0,-8,20,7,0,Math.PI,0);p.fill();box(p,-20,-9,40,4,2,'#a89878');oval(p,0,-14,7,4,'#ffd35c');oval(p,8,-12,1.5,1.5,Math.sin(t*2)>0?'#7dffe0':'#2a5a50');}
function plume(p,t,colour,h){for(let i=0;i<8;i++){const k=(t*.6+i/8)%1;oval(p,Math.sin(i*2.3)*k*h*.3,-k*h,4+k*h*.18,3+k*h*.12,colour+(Math.round((1-k)*150+40).toString(16).padStart(2,'0')));}}
function vent(p,t,colour,puff,h=60){p.fillStyle=colour;p.beginPath();p.moveTo(-16,2);p.quadraticCurveTo(0,-14,16,2);p.fill();oval(p,0,-6,5,2.2,'#1a1220');if(!ship.reduced)plume(p,t,puff,h);}
function geyser(p,t,colour='#dff6ff'){oval(p,0,-1,12,3.2,'#2a3a5a');oval(p,0,-2,6,2,'#8fd7ff');const k=ship.reduced?.6:.6+.4*Math.sin(t*6);
  p.fillStyle=colour+'aa';p.beginPath();p.moveTo(-4,-2);p.quadraticCurveTo(-7,-40*k,-2,-70*k);p.lineTo(2,-70*k);p.quadraticCurveTo(7,-40*k,4,-2);p.fill();
  for(let i=0;i<5;i++){const q=(t*.8+i/5)%1;oval(p,Math.sin(i*3)*10*q,-70*k-q*20,3+q*5,3+q*4,'rgba(255,255,255,'+(.6*(1-q))+')');}}
function updraft(p,t,colour){oval(p,0,-1,16,3.4,colour+'66');for(let i=0;i<5;i++){const q=(t*.9+i/5)%1,x=Math.sin(q*9+i)*8;p.strokeStyle='rgba(255,255,255,'+(.95*(1-q))+')';p.lineWidth=3.4;p.beginPath();p.moveTo(x-7,-q*90+6);p.lineTo(x,-q*90);p.lineTo(x+7,-q*90+6);p.stroke();}}
function flareJet(p,t){oval(p,0,-2,14,4,'#fff6c0');for(let i=0;i<7;i++){const q=(t*1.1+i/7)%1;oval(p,Math.sin(i*2+t*4)*6*q,-q*100,6-q*3,8-q*4,'rgba(255,'+Math.round(220-q*140)+',60,'+(1-q)+')');}
  p.strokeStyle='rgba(255,140,40,.8)';p.lineWidth=5;p.beginPath();p.arc(0,-6,34+Math.sin(t*2)*3,Math.PI*1.05,Math.PI*1.95);p.stroke();}
function cloudPuff(p,c,w=30){for(const [x,y,r] of [[-w*.6,-8,.5],[0,-13,.62],[w*.6,-8,.5],[-w*.2,-4,.55],[w*.3,-4,.5]])oval(p,x,y,w*r,w*r*.7,c);}
function iceBlock(p){box(p,-20,-30,40,31,4,'rgba(200,235,255,.92)');box(p,-14,-25,6,18,3,'rgba(255,255,255,.75)');line(p,[[-20,-12],[20,-18]],1,'#9fc8e8');}
function crystals(p,c){for(const [x,h,a] of [[-12,22,-.3],[-2,34,-.05],[9,26,.2],[18,16,.4]]){p.save();p.translate(x,2);p.rotate(a);p.fillStyle=c;p.beginPath();p.moveTo(-5,0);p.lineTo(0,-h);p.lineTo(5,0);p.fill();p.fillStyle='rgba(255,255,255,.45)';p.beginPath();p.moveTo(-5,0);p.lineTo(0,-h);p.lineTo(-1,0);p.fill();p.restore();}}
function saltGlow(p,t){const g=.5+.5*Math.sin(t*2);oval(p,0,-2,34,7,'rgba(255,255,255,'+(.5+.3*g)+')');oval(p,0,-2,18,4,'#ffffff');oval(p,0,-10,40,16,'rgba(255,255,255,'+(.08+.08*g)+')');}
function thermometer(p,t){box(p,-4,-46,8,40,4,'#f4f2ff');oval(p,0,-6,7,7,'#ff3b3b');box(p,-2,-40,4,34+Math.sin(t*3)*2,2,'#ff3b3b');for(let y=-40;y<-10;y+=6)line(p,[[4,y],[8,y]],1,'#8a8f9c');}
function compass(p,t){line(p,[[0,0],[0,-24]],2.4,'#8a8f9c');oval(p,0,-32,10,10,'#f4f2ff');p.save();p.translate(0,-32);p.rotate(Math.sin(t*1.3)*.5);p.fillStyle='#ff3b3b';p.beginPath();p.moveTo(-2.5,0);p.lineTo(0,-8);p.lineTo(2.5,0);p.fill();p.fillStyle='#4f7cff';p.beginPath();p.moveTo(-2.5,0);p.lineTo(0,8);p.lineTo(2.5,0);p.fill();p.restore();}
function cracks(p,c){for(const [a,b] of [[[-30,-1],[-6,-3]],[[-6,-3],[8,-1]],[[8,-1],[30,-4]],[[-6,-3],[-2,-1]]])line(p,[a,b],2.4,c);}
function diamond(p,t){p.save();p.translate(0,-30+Math.sin(t*2)*3);p.rotate(t*.6);p.fillStyle='#e6fbff';p.beginPath();p.moveTo(0,-10);p.lineTo(8,-2);p.lineTo(0,10);p.lineTo(-8,-2);p.fill();p.fillStyle='#9fe8f0';p.beginPath();p.moveTo(0,-10);p.lineTo(8,-2);p.lineTo(0,0);p.fill();p.restore();sparkle(p,10,-42,t);line(p,[[0,0],[0,-14]],1.6,'#b8d8e0');}
function iceHole(p,t){oval(p,0,-1,18,4,'#bfe6ff');oval(p,0,-1,13,2.6,'#2a5a8a');oval(p,Math.sin(t*2)*5,-1.5,2,1,'rgba(255,255,255,.7)');}
function rod(p,t){line(p,[[-10,0],[16,-34]],1.6,'#8a6a3e');line(p,[[16,-34],[22,-4+Math.sin(t*2)*2]],.8,'#ffffffaa');}
function heartSign(p){line(p,[[0,0],[0,-22]],2.4,'#a9794d');p.fillStyle='#ff6f91';p.beginPath();p.moveTo(0,-26);p.bezierCurveTo(-14,-36,-14,-48,-6,-48);p.bezierCurveTo(-2,-48,0,-45,0,-43);p.bezierCurveTo(0,-45,2,-48,6,-48);p.bezierCurveTo(14,-48,14,-36,0,-26);p.fill();}
function lavaCrack(p,t){const g=.6+.4*Math.sin(t*3);line(p,[[-26,-1],[-8,-3],[6,-1],[24,-3]],4,'rgba(255,'+Math.round(90+60*g)+',30,.95)');line(p,[[-26,-1],[-8,-3],[6,-1],[24,-3]],1.4,'#fff2a0');}
function pancake(p,c){p.fillStyle=c;p.beginPath();p.moveTo(-30,1);p.quadraticCurveTo(-28,-12,0,-13);p.quadraticCurveTo(28,-12,30,1);p.fill();oval(p,0,-11,22,2.4,'rgba(255,255,255,.18)');}
function sunspot(p,t){oval(p,0,-2,30,6,'#a8300a');oval(p,0,-2,16,3.6,'#5a1404');}
function station(p,t){box(p,-26,-6,52,6,2,'#8a8f9c');for(const x of [-22,22])line(p,[[x,-6],[x,-30]],2,'#b8bcc8');box(p,-30,-40,60,10,3,'#d8dbe6');box(p,-26,-38,52,6,2,Math.sin(t*2)>0?'#ffd35c':'#c9a24a');}
function rockCover(a,b,w=46,h=32){return p=>boulder(p,w,h,a,b);}
const cloudCover=c=>p=>cloudPuff(p,c,30);

/* ---- weather, drawn over everything ---- */
function weather(kind,time){
  if(!kind||ship.reduced)return;
  const t=time/1000,shift=walk.x*1.2;
  if(kind==='snow'||kind==='ash'||kind==='diamond'){
    const colour={snow:'rgba(255,255,255,.75)',ash:'rgba(255,232,120,.65)',diamond:'rgba(220,250,255,.9)'}[kind];
    for(let i=0;i<34;i++){const x=((i*97.3-shift*.6+Math.sin(t+i)*14)%width+width)%width,y=((i*61.7+time*(.02+i%4*.008))%(height+20))-10,r=kind==='diamond'?1.6+i%3:1.2+i%3*.6;
      if(kind==='diamond'){ctx.fillStyle=colour;ctx.beginPath();ctx.moveTo(x,y-r*1.6);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r*1.6);ctx.lineTo(x-r,y);ctx.fill();}else oval(ctx,x,y,r,r,colour);}
  }else if(kind==='rain'||kind==='acid'){
    ctx.strokeStyle=kind==='acid'?'rgba(255,220,120,.35)':'rgba(255,220,170,.35)';ctx.lineWidth=1.3;ctx.beginPath();
    for(let i=0;i<40;i++){const x=((i*83.1-shift*.5+time*.05)%width+width)%width,y=((i*47.3+time*.35)%(height*(kind==='acid'?.45:1.05)));ctx.moveTo(x,y);ctx.lineTo(x-3,y+12);}ctx.stroke();
  }else if(kind==='wind'||kind==='gale'){
    ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=1.4;ctx.beginPath();const fast=kind==='gale'?.3:.12;
    for(let i=0;i<26;i++){const x=width*1.2-((i*97.3+time*(fast+i%5*.03)+shift)%(width*1.4)),y=(i*61.7%height)*.95+Math.sin(t*2+i)*7;ctx.moveTo(x,y);ctx.lineTo(x+16+i%4*8,y-2);}ctx.stroke();
  }else if(kind==='embers'){
    for(let i=0;i<30;i++){const x=((i*91.7-shift*.4+Math.sin(t*1.5+i)*18)%width+width)%width,y=height-((i*53.3+time*(.04+i%3*.02))%(height+20)),r=1.2+i%3;oval(ctx,x,y,r,r,'rgba(255,'+(150+i%4*25)+',60,.8)');}
  }
}

/* ---- the sky ---- */
function worldSky(k,time,turn){
  const g=ctx.createLinearGradient(0,0,0,height);for(const [at,c] of k.stops)g.addColorStop(at,c);ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  const m=Math.min(width,height);
  if(k.stars){ctx.fillStyle='#fff';for(const [i,s] of stars.entries()){if(i%3)continue;const x=((s.p[0]+1)/2*width*1.3+turn*70+width*4)%(width*1.3),y=(s.p[1]+1)/2*height*.55;ctx.globalAlpha=s.alpha*k.stars*(1-y/(height*.6));ctx.fillRect(x,y,1.5,1.5);}ctx.globalAlpha=1;}
  if(k.aurora&&!ship.reduced)for(let b=0;b<3;b++){ctx.beginPath();for(let x=0;x<=width;x+=12){const y=height*(.12+b*.05)+Math.sin(x*.012+time*.0008+b)*16;x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.strokeStyle=['rgba(120,255,190,.22)','rgba(120,220,255,.16)','rgba(200,140,255,.12)'][b];ctx.lineWidth=18-b*4;ctx.stroke();}
  if(k.sun){const sx=width*k.sun[0]+Math.sin(turn)*width*.16,sy=height*k.sun[1],R=m*k.sun[2];for(const [f,a] of [[4.2,.10],[2.4,.18],[1.4,.4],[1,1]])oval(ctx,sx,sy,R*f,R*f,k.sun[3]+a+')');}
  if(k.ring){ctx.save();ctx.translate(width*.5-Math.sin(turn)*width*.1,height*.98);ctx.rotate(-.14);for(const [r,w,c] of [[1.25,26,'rgba(230,210,170,.55)'],[1.13,12,'rgba(200,180,150,.4)'],[1.02,18,'rgba(240,226,196,.6)'],[.9,8,'rgba(180,160,140,.35)']]){ctx.beginPath();ctx.ellipse(0,0,width*r,height*r*.62,0,Math.PI,0);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();}ctx.restore();}
  if(k.planet){const [key,size,px,py,alpha=1]=k.planet,r=m*size,x=width*px-Math.sin(turn)*width*.2,y=height*py;ctx.globalAlpha=alpha;drawGlobe(ctx,bodies[key],x,y,r,.6+time*.00002,.2,detail(r,240),.3,[-.6,.35,.7]);ctx.globalAlpha=1;}
  if(k.moon){const [size,px,py,c]=k.moon,r=m*size,x=width*px-Math.sin(turn+.6)*width*.14,y=height*py;oval(ctx,x,y,r,r,shade(ctx,x,y,r,'#ffffff',c));for(const [dx,dy,f] of [[-.3,-.2,.2],[.25,.15,.14],[.05,.35,.1]])oval(ctx,x+dx*r,y+dy*r,r*f,r*f,'rgba(60,50,70,.25)');}
  for(const [key,size,px,py] of k.moons||[]){const r=m*size,x=width*px-Math.sin(turn+px*3)*width*.1,y=height*py;drawGlobe(ctx,bodies[key],x,y,r,.4,.1,detail(r,120),.3,[-.6,.35,.7]);}
  if(k.storm){const [c,px,py,w]=k.storm,x=width*px-Math.sin(turn)*width*.25,y=height*py,R=m*w;ctx.save();ctx.translate(x,y);ctx.scale(1,.45);oval(ctx,0,0,R,R,c);for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(0,0,R*(.35+i*.2),time*.0004+i,time*.0004+i+3.6);ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=R*.08;ctx.stroke();}ctx.restore();}
  if(k.clouds){const drift=ship.reduced?0:time*.006;for(let i=0;i<6;i++){const span=width*1.6,x=((i*span/6+turn*50*(1+i%3*.5)+drift*(1+i%2*.6))%span+span)%span-width*.3,y=height*(.06+((i*.29)%.32)),r=m*(.04+(i%3)*.014);
    for(const [dx,dy,f] of [[0,0,1],[1.1,.2,.8],[-1,.25,.75],[.4,-.45,.8]])oval(ctx,x+dx*r,y+dy*r,f*r*1.2,f*r*.75,k.clouds);}}
  if(k.haze){ctx.fillStyle=k.haze;ctx.fillRect(0,0,width,height);}
}

/* ---- land, pools and puffy cloud tops ---- */
function landBands(w,spot,s){
  ctx.lineCap='butt';ctx.lineJoin='round';
  for(const [a,b,colour,wide=12] of w.bands||[]){
    if(Math.abs(arc((a+b)/2,walk.x))>(b-a)/2+1.8*GLOBE)continue;
    ctx.beginPath();for(let x=a;x<=b;x+=5){const [px,py]=spot(x,w.height(x)-3);x===a?ctx.moveTo(px,py):ctx.lineTo(px,py);}
    ctx.strokeStyle=colour;ctx.lineWidth=wide*s;ctx.stroke();
  }
}
function drawPools(w,spot,alpha,t){
  for(const pool of w.pools||[]){
    const [c,,depth,colour]=pool,top=-depth*.2;
    if(!pool.edge){let a=c,b=c;while(w.height(a-2)<top&&c-a<600)a-=2;while(w.height(b+2)<top&&b-c<600)b+=2;pool.edge=[a,b];}
    const [a,b]=pool.edge;if(Math.abs(arc(c,walk.x))>2*GLOBE)continue;
    const wave=x=>top+(ship.reduced?0:1.4*Math.sin(x*.08+t*1.8));
    ctx.beginPath();for(let x=a;x<=b;x+=4){const [px,py]=spot(x,Math.max(wave(x),w.height(x)));x===a?ctx.moveTo(px,py):ctx.lineTo(px,py);}
    for(let x=b;x>=a;x-=4){const [px,py]=spot(x,w.height(x)-2);ctx.lineTo(px,py);}
    ctx.closePath();ctx.fillStyle=colour+alpha+')';ctx.fill();
  }
}
function puffyTops(w,spot,s,t){
  for(let d=-1.7*GLOBE;d<=1.7*GLOBE;d+=17){
    const x=Math.round((walk.x+d)/17)*17,[px,py]=spot(x,w.height(x)-2),r=(9+((x*7)%5))*s;
    oval(ctx,px,py,r,r*.8,w.puff);
  }
}
const cloudLedge=c=>(p,wide)=>{for(const [x,y,r] of [[-wide*.35,6,.32],[0,2,.42],[wide*.35,6,.32],[-wide*.1,10,.36],[wide*.2,12,.3]])oval(p,x,y,wide*r,wide*r*.62,c);oval(p,0,-1,wide*.46,4,'rgba(255,255,255,.6)');};

/* ---- one world from its description ---- */
function makeWorld(key,o){
  const maxH=o.jump*o.jump/(2*o.gravity);
  const height=x=>{let y=(o.wave?o.wave[0]*Math.sin(x*tau/BASE_LAP*o.wave[1])+o.wave[2]*Math.sin(x*tau/BASE_LAP*o.wave[3]):0);
    for(const [c,w,d] of o.bumps||[])y+=bump(x,c,w,d);for(const [c,w,d] of o.pits||[])y+=pit(x,c,w,d);for(const [c,w,d] of o.pools||[])y-=bump(x,c,w,d);return y;};
  WALKS[key]={name:o.name,mood:o.mood,gravity:o.gravity,jump:o.jump,ground:o.ground,rim:o.rim,dustColour:o.dust,height,
    ledges:o.ledges||stairs(o.stairs,maxH),bits:o.bits,hills:o.hills,bands:o.bands,pools:o.pools,puff:o.puff,ledge:o.ledge,
    under(spot,s,t){if(this.puff)puffyTops(this,spot,s,t);landBands(this,spot,s);drawPools(this,spot,.9,t);},
    over(spot,s,t){drawPools(this,spot,.35,t);weather(o.weather,t*1000);}};
  WORLD_SKIES[key]=o.sky;WORLD_THINGS[key]=o.things;
  SIGHTS[key]=[];o.things();   // building the list once registers its sights
}
function sight(key,x,id,title,lines,draw,alt){
  const full=key+':'+id,list=SIGHTS[key];if(list&&!list.some(s=>s.full===full))list.push({id,full,name:title});
  return {x,alt,label:'Look',draw,mark:()=>!ship.wonders.includes(full),async act(){
    const fresh=!ship.wonders.includes(full);if(fresh){ship.wonders.push(full);save();sound('scan');}
    const n=sightsFound(key),of=SIGHTS[key].length;
    await talk(title,[...lines,fresh?'+'+WONDER_POINTS+' points. Sights here: '+n+' of '+of+'.':'Still worth a look.']);
  }};
}
const launcher=(x,launch,draw)=>({x,launch,draw});
const sightsFound=key=>(SIGHTS[key]||[]).filter(s=>ship.wonders.includes(s.full)).length;
const allSights=()=>Object.values(SIGHTS).flat();

/* ===================== the worlds ===================== */
makeWorld('sun',{name:'The Sun',mood:'sun',gravity:600,jump:320,ground:['#fff2a0','#ffaa30','#a8300a'],rim:'#ffffe0',dust:'#ffd060',puff:'rgba(255,236,150,.55)',
  wave:[5,11,3,29],stairs:2150,weather:'embers',hills:[[.5,80,'#c8400a'],[.72,44,'#e8641a']],
  bits:[[300,6,40],[800,7,210],[1700,7,210],[2230,5,110]],
  sky:{stops:[[0,'#2a0400'],[.35,'#8a1a00'],[.7,'#ff5a10'],[1,'#ffb040']],stars:.25},
  things:()=>[
    local(160,31,[['Hope your boots are rated for 5,500 degrees.','That’s just the surface. The middle is millions.'],['I’m a professional sunbather.','Day 9,000. Still no tan.']]),
    sight('sun',450,'mass','The Sun',['The Sun holds about 99.8% of all the mass in the solar system.','About a million Earths could fit inside it.'],station),
    launcher(800,480,flareJet),
    hiddenDog(1100,'sunny',p=>{box(p,-22,-36,44,36,3,'#c8ccd8');box(p,-18,-32,36,4,1,'#ffd35c');for(const y of [-24,-16])line(p,[[-16,y],[16,y]],1.2,'#8a8f9c');},-1),
    sight('sun',1400,'light','Sunlight',['Light from here takes about 8 minutes to reach Earth.','So the sunshine you see on Earth left here 8 minutes ago.'],telescope),
    launcher(1700,480,flareJet),
    sight('sun',1950,'spots','Sunspots',['Darker, cooler patches come and go on the Sun.','They rise and fall in a cycle of about 11 years.'],sunspot),
    local(2380,37,[['Solar flare! Duck!','Just kidding. You can’t duck a flare.'],['Everything on Earth runs on sunlight.','Even you. Mostly sandwiches.']])
  ]});

makeWorld('mercury',{name:'Mercury',mood:'dark',gravity:300,jump:230,ground:['#b9ada3','#7c7069','#2e2630'],rim:'#e8ddd2',dust:'#d8ccc0',
  wave:[5,9,3,23],pits:[[620,320,70],[1500,170,40]],bumps:[[2020,260,60]],ledges:[[1730,48,48],[1810,48,85]],hills:[[.5,70,'#3a2e36'],[.72,40,'#54464c']],
  bits:[[300,6,40],[620,7,-20],[1810,5,125],[2020,6,100]],
  sky:{stops:[[0,'#04030a'],[1,'#1a1420']],stars:.9,sun:[.3,.22,.15,'rgba(255,250,230,']},
  things:()=>[
    local(170,34,[['Sunscreen? Factor nine million.','Last chance before the day side.'],['A day here lasts two of our years.','I get a birthday every breakfast.']]),
    deco(360,p=>{boulder(p,30,22,'#a89c94','#4a3e44');}),
    sight('mercury',620,'caloris','Caloris Basin',['A giant crater about 1,550 km wide.','The rock that made it hit so hard it jumbled the land on the far side of the planet.'],(p,t)=>flag(p,t,'#ffb45c')),
    deco(900,p=>boulder(p,44,30,'#a89c94','#4a3e44')),
    hiddenDog(1080,'toast',rockCover('#b5a89e','#4c4046'),-1),
    local(1270,40,[['It’s about 430 °C here by day.','At night it drops below minus 170.'],['Don’t stand in the sun too long.','You’ll come out medium rare.']]),
    sight('mercury',1500,'ice','Ice in the shadows',['Some craters near the poles never see the Sun.','Water ice hides in them, on the planet closest to the Sun.'],p=>crystals(p,'#cfeaff')),
    sight('mercury',1810,'close','The Sun, up close',['From here the Sun looks about three times bigger than from Earth.','A year on Mercury is just 88 Earth days.'],telescope,85),
    signpost(2020,'Beagle Rupes','A cliff over 600 km long. Mercury wrinkled like a raisin as it cooled and shrank.'),
    local(2290,46,[['I moved here for the short years.','Big mistake. Very long days.']])
  ]});

makeWorld('venus',{name:'Venus',mood:'fire',gravity:560,jump:300,ground:['#e6a24a','#a8622c','#3a1f1c'],rim:'#ffd27a',dust:'#ffcf8a',
  wave:[4,8,3,21],bumps:[[700,440,190],[1900,220,30]],ledges:[[1250,48,42],[1330,48,74]],weather:'acid',hills:[[.5,90,'#a8501e'],[.72,50,'#c86a2a']],
  bits:[[300,6,40],[700,7,230],[1330,5,110],[2200,6,40]],
  sky:{stops:[[0,'#6a2a0a'],[.35,'#b8561a'],[.7,'#e8963a'],[1,'#ffd88a']],sun:[.5,.12,.05,'rgba(255,220,160,'],clouds:'rgba(255,200,120,.45)',haze:'rgba(255,170,70,.12)'},
  things:()=>[
    local(170,43,[['Bring a raincoat. The rain is acid.','It never reaches the ground though. Too hot.'],['The Sun rises in the west here.','Venus spins backwards. Nobody told it.']]),
    sight('venus',320,'venera','The Venera 13 lander',['A Soviet probe that landed here in 1982.','It sent back colour pictures, then cooked after about two hours.'],venera),
    deco(520,(p,t)=>lavaCrack(p,t)),
    sight('venus',700,'maat','Maat Mons',['The tallest volcano on Venus, about 8 km high.','Old lava plains cover most of the planet.'],(p,t)=>vent(p,t,'#8a4a2a','#ffb47a',40)),
    deco(890,(p,t)=>lavaCrack(p,t)),
    hiddenDog(1060,'sizzle',rockCover('#d8884a','#6a3020'),1),
    sight('venus',1330,'hot','The hottest planet',['It’s about 465 °C here, hot enough to melt lead.','The thick air traps heat like a blanket you can’t kick off.'],thermometer,74),
    local(1560,49,[['I came for the views.','There are no views.'],['A day here is longer than a year.','Birthdays are complicated.']]),
    {...signpost(1900,'Pancake domes','Flat-topped volcanoes made of thick, sticky lava.'),draw:p=>pancake(p,'#c8783a')},
    local(2220,52,[['The air here would squash you like a deep-sea diver.','Lucky you’ve got that suit.']])
  ]});

makeWorld('ceres',{name:'Ceres',mood:'dark',gravity:140,jump:175,ground:['#a39c9a','#6c6563','#262229'],rim:'#d8d2d0',dust:'#cfc8c6',
  wave:[5,7,3,19],pits:[[900,290,80]],bumps:[[1700,230,120]],ledges:[[400,48,58],[480,48,102]],hills:[[.55,60,'#2e2a34'],[.75,32,'#44404a']],
  bits:[[160,5,40],[480,5,140],[900,7,-30],[1700,7,170]],
  sky:{stops:[[0,'#030308'],[1,'#141018']],stars:1,sun:[.25,.2,.045,'rgba(255,246,220,']},
  things:()=>[
    local(170,55,[['Welcome to the asteroid belt!','Mind the asteroids. Kidding. They’re miles apart.'],['Ceres is the biggest thing in the belt.','About 940 km wide. Huge, for round here.']]),
    sight('ceres',900,'occator','Occator Crater',['Those bright spots are salt.','Salty water seeped up from below and dried in the sun.'],saltGlow),
    hiddenDog(1150,'pebble',rockCover('#a8a0a0','#4a4448',40,28),-1),
    local(1380,58,[['NASA’s Dawn spacecraft circled Ceres for years.','It never even waved.']]),
    sight('ceres',1700,'ahuna','Ahuna Mons',['A mountain made by an ice volcano.','It’s about 4 km tall, and alone on a flat plain.'],(p,t)=>vent(p,t,'#8a8488','#e6f4ff',30)),
    sight('ceres',2120,'first','The first one found',['Ceres was the first object found in the asteroid belt, in 1801.','Now it counts as a dwarf planet, like Pluto.'],telescope),
    local(2330,61,[['Low gravity. Huge jumps.','Try the ledges by the landing pad.']])
  ]});

makeWorld('io',{name:'Io',mood:'fire',gravity:260,jump:230,ground:['#e8d260','#b08a2a','#3a2a18'],rim:'#fff0a0',dust:'#f0e090',
  wave:[5,9,3,23],bumps:[[650,320,110],[2060,200,60]],pools:[[1450,260,38,'rgba(255,90,30,']],ledges:[[1790,48,54],[1870,48,96]],weather:'ash',hills:[[.5,76,'#8a6a1a'],[.72,42,'#b08a2a']],
  bits:[[300,5,40],[650,8,330],[1870,5,136],[2300,5,40]],
  sky:{stops:[[0,'#04030a'],[1,'#1e1610']],stars:.6,sun:[.2,.15,.04,'rgba(255,246,220,'],planet:['jupiter',.26,.74,.3]},
  things:()=>[
    local(160,64,[['Everything smells like rotten eggs.','That’s sulfur. Or Gary.'],['Jupiter squeezes Io like a stress ball.','That’s what heats the volcanoes.']]),
    sight('io',400,'volcanoes','The most volcanic place known',['Io has over 400 active volcanoes.','Jupiter’s pull squeezes it, and the heat melts the rock inside.'],(p,t)=>vent(p,t,'#c8a030','#fff4a0',40)),
    sight('io',590,'pele','Pele',['A volcano that sprays a plume hundreds of km up into space.','Stand right on top for a ride.'],(p,t)=>flag(p,t,'#ff7a3c')),
    launcher(650,400,(p,t)=>{vent(p,t,'#8a6a1a','#e8f0ff',120);}),
    hiddenDog(960,'ember',rockCover('#f0c840','#a85a1a'),1),
    local(1180,67,[['Don’t paddle in the orange bit.','That’s lava. Very rude lava.']]),
    sight('io',1300,'loki','Loki Patera',['A lake of lava about 200 km across.','Its crust cools, cracks and sinks again and again.'],(p,t)=>flag(p,t,'#ffd35c')),
    deco(2060,(p,t)=>vent(p,t,'#a8822a','#ffe6a0',50)),
    local(2280,70,[['Jupiter fills half the sky.','You get used to it. No you don’t.']])
  ]});

makeWorld('europa',{name:'Europa',mood:'ice',gravity:150,jump:180,ground:['#f2eee6','#b9a89a','#3a3040'],rim:'#ffffff',dust:'#f4f0ea',
  wave:[4,8,3,21],pits:[[1300,200,50]],ledges:[[1600,48,56],[1680,48,100]],weather:'snow',hills:[[.55,60,'#8a7a8a'],[.75,32,'#a898a8']],
  bands:[[700,760,'#a8603a',6],[1980,2060,'#a8603a',6],[2200,2240,'#a8603a',6]],
  bits:[[300,5,40],[900,7,260],[1680,5,140],[1900,7,260]],
  sky:{stops:[[0,'#04030a'],[1,'#141626']],stars:.8,sun:[.2,.16,.035,'rgba(255,246,220,'],planet:['jupiter',.34,.72,.32]},
  things:()=>[
    local(160,73,[['Under this ice there’s a whole ocean.','I’ve never seen it. The ice is miles thick.'],['Jupiter is so close I can hear it.','I can’t. But it feels loud.']]),
    sight('europa',420,'ocean','A hidden ocean',['Under the ice is a salty ocean.','It may hold twice as much water as all of Earth’s oceans.'],iceHole),
    deco(600,(p,t)=>{iceHole(p,t);rod(p,t);}),
    local(640,76,[['I’m fishing.','Nothing yet. Fourth year.'],['Shh. You’ll scare the fish.','If there are fish.']]),
    launcher(900,300,geyser),
    sight('europa',1000,'plumes','Water plumes',['Telescopes have spotted what look like plumes of water here.','A spacecraft called Europa Clipper is on its way to take a closer look.'],telescope),
    hiddenDog(1300,'frosty',iceBlock,-1),
    launcher(1900,300,geyser),
    sight('europa',2150,'cracks','The cracks',['The long brown streaks are cracks in the ice.','Salt from the ocean below may be what stains them.'],p=>cracks(p,'#8a4a2a')),
    local(2380,79,[['Slippery out here.','I fell over in 2019. Still sliding.']])
  ]});

makeWorld('ganymede',{name:'Ganymede',mood:'ice',gravity:180,jump:195,ground:['#b8aa9a','#7a6c5e','#2e2630'],rim:'#e0d6ca',dust:'#d8ccbe',
  wave:[6,30,4,11],stairs:1420,hills:[[.55,64,'#3a3240'],[.75,34,'#544a56']],
  bits:[[300,5,40],[900,6,40],[1500,5,146],[2000,6,40]],
  sky:{stops:[[0,'#04030a'],[1,'#141420']],stars:.7,aurora:true,sun:[.2,.18,.035,'rgba(255,246,220,'],planet:['jupiter',.22,.76,.26]},
  things:()=>[
    local(160,82,[['Ganymede is the biggest moon there is.','Bigger than Mercury! Mercury doesn’t like to talk about it.']]),
    sight('ganymede',420,'biggest','The biggest moon',['Ganymede is about 5,270 km wide.','That’s wider than the planet Mercury.'],(p,t)=>flag(p,t,'#7ddc93')),
    sight('ganymede',900,'aurora','Northern lights',['Ganymede is the only moon with its own magnetic field.','It makes glowing auroras, like Earth’s.'],compass),
    hiddenDog(1150,'magnet',rockCover('#b0a292','#4a3e36'),-1),
    local(1680,85,[['Those grooves? Ice that cracked and slid.','Very slowly. Over billions of years.']]),
    sight('ganymede',1950,'grooves','Grooved land',['Long ridges and grooves cross the bright parts of Ganymede.','The icy crust stretched and cracked long ago.'],p=>cracks(p,'#5a4c40')),
    signpost(2300,'JUICE','A European spacecraft on its way to study Ganymede. It should reach Jupiter in 2031.')
  ]});

makeWorld('callisto',{name:'Callisto',mood:'dark',gravity:170,jump:190,ground:['#7a6e62','#4a4038','#1c1820'],rim:'#b0a494',dust:'#a89c8c',
  wave:[4,9,3,23],pits:[[500,140,40],[900,460,60],[1500,170,45],[2120,120,35]],ledges:[[1800,48,56],[1880,48,98]],hills:[[.55,60,'#2a2430'],[.75,32,'#3a3440']],
  bits:[[300,5,40],[900,7,-10],[1880,5,138],[2350,5,40]],
  sky:{stops:[[0,'#030308'],[1,'#100e16']],stars:1,sun:[.25,.2,.035,'rgba(255,246,220,'],planet:['jupiter',.18,.7,.22]},
  things:()=>[
    local(160,88,[['It’s quiet here. Nothing has happened for four billion years.','I’m waiting for something to happen.']]),
    sight('callisto',900,'valhalla','Valhalla',['A huge crater with rings around it, like ripples in a pond.','Rings and all, it’s about 3,800 km across.'],(p,t)=>flag(p,t,'#b98cff')),
    hiddenDog(1250,'shadow',rockCover('#5a5048','#1e1a20'),1),
    sight('callisto',1500,'craters','Craters everywhere',['Callisto is one of the most cratered places in the solar system.','Its surface is about 4 billion years old.'],telescope),
    local(2000,91,[['Jupiter’s radiation is weaker out here.','That’s why people dream of a base on Callisto.']]),
    local(2370,94,[['Watch your step.','And that step. And that one.']])
  ]});

makeWorld('enceladus',{name:'Enceladus',mood:'ice',gravity:130,jump:165,ground:['#f4fbff','#b8d0dc','#2e3a4a'],rim:'#ffffff',dust:'#eaf6ff',
  wave:[4,8,3,21],stairs:2080,weather:'snow',hills:[[.55,60,'#8aa0b8'],[.75,32,'#a8c0d4']],
  bands:[[1180,1220,'#4f8ad8',7],[1380,1420,'#4f8ad8',7],[1580,1620,'#4f8ad8',7]],
  bits:[[300,5,40],[1200,6,280],[1600,6,280],[2160,5,140]],
  sky:{stops:[[0,'#04030a'],[1,'#121628']],stars:.8,sun:[.22,.18,.03,'rgba(255,246,220,'],planet:['saturn',.24,.68,.3]},
  things:()=>[
    local(160,97,[['Saturn always hangs right there.','I’ve never seen the back of it.']]),
    sight('enceladus',450,'shiny','The shiniest moon',['Enceladus is covered in fresh, clean ice.','It reflects almost all the sunlight that hits it.'],p=>crystals(p,'#dff4ff')),
    hiddenDog(800,'sprinkles',iceBlock,-1),
    launcher(1200,290,geyser),
    sight('enceladus',1300,'stripes','Tiger stripes',['Four long cracks near the south pole spray water into space.','Ride a geyser! They blast up from the stripes.'],p=>cracks(p,'#4f8ad8')),
    launcher(1400,290,geyser),
    launcher(1600,290,geyser),
    sight('enceladus',1900,'ring','Making a ring',['The spray from these geysers feeds one of Saturn’s rings, the E ring.','The Cassini spacecraft flew right through the plumes.'],telescope),
    local(2380,100,[['Bring a snack. The ocean down there might have food in it.','For microbes. Not you.']])
  ]});

makeWorld('titan',{name:'Titan',mood:'ice',gravity:200,jump:210,ground:['#c98a4a','#8a5a30','#2e1e1c'],rim:'#e8b070',dust:'#e0a868',
  wave:[4,8,3,21],bumps:[[500,180,30],[640,180,34],[780,180,28]],pools:[[1400,380,46,'rgba(40,28,22,']],stairs:1960,weather:'rain',hills:[[.5,80,'#7a4a20'],[.72,44,'#9a6a34']],
  bits:[[300,5,40],[640,6,80],[1400,7,40],[2040,5,150]],
  sky:{stops:[[0,'#4a2408'],[.4,'#a8601e'],[.75,'#d89040'],[1,'#e8b060']],sun:[.3,.16,.03,'rgba(255,230,180,'],planet:['saturn',.2,.72,.22,.35],haze:'rgba(220,140,60,.15)'},
  things:()=>[
    local(160,103,[['It rains here. Not water. Methane.','Bring a very strange umbrella.']]),
    sight('titan',330,'huygens','The Huygens probe',['It landed here in 2005.','It’s still the farthest landing ever made.'],huygens),
    sight('titan',640,'dunes','Dark dunes',['Dunes like these wrap around Titan’s middle.','The sand isn’t rock. It’s gunk that fell from the sky.'],(p,t)=>flag(p,t,'#ffd35c')),
    hiddenDog(950,'drizzle',rockCover('#a8703a','#4a2a1a'),1),
    sight('titan',1400,'kraken','Kraken Mare',['The biggest sea on Titan, full of liquid methane and ethane.','Titan is the only place besides Earth known to have lakes and seas.'],(p,t)=>flag(p,t,'#7dffe0')),
    local(1720,106,[['NASA plans to send a flying drone here.','It’s called Dragonfly. I’m a bit nervous.']]),
    sight('titan',2250,'air','Thick air',['Titan is the only moon with thick air.','With wings strapped on, a person could fly here.'],(p,t)=>{line(p,[[0,0],[0,-30]],1.6,'#d8dbe6');p.fillStyle='#fff3e0';p.beginPath();p.moveTo(0,-30);p.lineTo(-18,-22);p.lineTo(0,-24);p.lineTo(18,-22);p.fill();})
  ]});

makeWorld('pluto',{name:'Pluto',mood:'ice',gravity:120,jump:165,ground:['#e8d6c4','#a88a74','#2e2430'],rim:'#fff4ea',dust:'#f4e8dc',
  wave:[4,8,3,21],bumps:[[1820,210,110],[1960,160,70]],stairs:2170,weather:'snow',hills:[[.55,64,'#5a4a56'],[.75,34,'#7a6a74']],
  bands:[[1050,1560,'#fffaf4',14]],
  bits:[[300,5,40],[1300,7,40],[1820,6,160],[2250,5,150]],
  sky:{stops:[[0,'#020206'],[1,'#120e18']],stars:1,sun:[.22,.16,.02,'rgba(255,246,220,'],moon:[.13,.74,.26,'#8a8090']},
  things:()=>[
    local(160,109,[['Still a planet in my heart.','Don’t start.'],['It takes 248 years to go round the Sun.','Still waiting for summer.']]),
    sight('pluto',450,'charon','Charon',['Pluto’s biggest moon is about half as wide as Pluto.','The two always keep the same faces turned to each other.'],telescope),
    hiddenDog(800,'valentine',iceBlock,1),
    sight('pluto',1300,'heart','The heart',['This big bright plain is shaped like a heart.','It’s a glacier of frozen nitrogen, about 1,000 km wide.'],heartSign),
    local(1560,112,[['New Horizons flew past in 2015.','It waved at me. I waved back.']]),
    sight('pluto',1820,'mountains','Ice mountains',['These mountains are made of water ice.','Out here it’s so cold that ice is hard as rock.'],(p,t)=>flag(p,t,'#4fb3ff')),
    local(2390,115,[['It’s about minus 230 out here.','Good thing you brought a jacket. And a spaceship.']])
  ]});

/* the gas giants: cloud decks with floating islands and updrafts */
function giant(key,o){makeWorld(key,{wave:[6,6,4,17],ledge:cloudLedge(o.puff.replace(/[\d.]+\)$/,'.95)')),...o});}
giant('jupiter',{name:'Jupiter',mood:'gas',gravity:700,jump:340,ground:['#f0d8b4','#c89a6a','#5a3a2a'],rim:'#fff2dc',dust:'#fff0d8',puff:'rgba(255,240,215,.7)',
  ledges:[[1960,54,44],[2040,54,78]],weather:'wind',hills:[[.5,80,'#b87a50'],[.72,44,'#d8a878']],
  bands:[[300,700,'#e0aa7a',14],[1100,1300,'#c8845a',14],[2200,2450,'#e8c8a0',14]],
  bits:[[300,5,40],[800,6,180],[1700,6,180],[2040,5,118]],
  sky:{stops:[[0,'#2a1e34'],[.35,'#8a5a44'],[.7,'#e0a878'],[1,'#ffe0b0']],sun:[.2,.14,.03,'rgba(255,246,220,'],storm:['#c8542a',.68,.42,.2],moons:[['io',.035,.5,.14],['europa',.03,.86,.1]]},
  things:()=>[
    local(160,118,[['Gravity here is over twice Earth’s.','That’s why your jumps are so short.'],['Don’t look down. There is no down.','It’s just clouds, all the way.']]),
    sight('jupiter',450,'redspot','The Great Red Spot',['A storm wider than the whole Earth.','People have watched it spin for over 150 years.'],telescope),
    launcher(800,520,(p,t)=>updraft(p,t,'#ffffff')),
    hiddenDog(1100,'bubbles',cloudCover('rgba(255,240,220,.96)'),1),
    sight('jupiter',1400,'giant','The biggest planet',['Jupiter is more than twice as heavy as all the other planets put together.','A day here lasts only about 10 hours.'],(p,t)=>flag(p,t,'#ff7a3c')),
    launcher(1700,520,(p,t)=>updraft(p,t,'#ffffff')),
    sight('jupiter',2040,'lightning','Giant lightning',['Lightning here can be far stronger than on Earth.','It flashes deep down in the clouds.'],(p,t)=>{if(Math.sin(t*5)>.7){p.strokeStyle='#fff8a0';p.lineWidth=2.4;p.beginPath();p.moveTo(-6,-46);p.lineTo(2,-30);p.lineTo(-3,-28);p.lineTo(6,-10);p.stroke();}cloudPuff(p,'rgba(120,110,140,.9)',22);},78),
    local(2330,121,[['I’ve been falling for six years.','It’s quite relaxing, actually.']])
  ]});
giant('saturn',{name:'Saturn',mood:'gas',gravity:420,jump:290,ground:['#f2e2bc','#c8a878','#4a3828'],rim:'#fff6e0',dust:'#fff2d8',puff:'rgba(255,246,225,.7)',
  stairs:2200,weather:'wind',hills:[[.5,80,'#c8a878'],[.72,44,'#e0c89a']],bands:[[500,900,'#e6cfa0',14],[1500,1800,'#d8bc8a',14]],
  bits:[[300,5,40],[900,6,200],[1800,6,200],[2280,5,140]],
  sky:{stops:[[0,'#221e36'],[.4,'#7a6458'],[.75,'#e0c89a'],[1,'#f6e8c8']],sun:[.2,.14,.028,'rgba(255,246,220,'],ring:true,moons:[['titan',.04,.82,.12]]},
  things:()=>[
    local(160,124,[['Saturn would float in a big enough bathtub.','I’ve been looking for the bathtub.']]),
    sight('saturn',450,'float','Lighter than water',['Saturn is so light for its size, it would float in water.','Its rings are mostly chunks of ice.'],(p,t)=>flag(p,t,'#ffd35c')),
    launcher(900,420,(p,t)=>updraft(p,t,'#ffffff')),
    hiddenDog(1150,'halo',cloudCover('rgba(255,246,228,.96)'),-1),
    sight('saturn',1400,'rings','The rings',['The main rings are about 280,000 km across.','But in most places they’re less than a kilometre thick.'],telescope),
    launcher(1800,420,(p,t)=>updraft(p,t,'#ffffff')),
    sight('saturn',2030,'hexagon','The hexagon',['A six-sided storm sits on Saturn’s north pole.','Each side is wider than the Earth.'],(p,t)=>{line(p,[[0,0],[0,-20]],2.4,'#a9794d');p.fillStyle='#e8c070';p.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;p.lineTo(Math.cos(a)*12,-32+Math.sin(a)*12);}p.fill();}),
    local(2400,127,[['The rings look close, right?','They’re tens of thousands of km away.']])
  ]});
giant('uranus',{name:'Uranus',mood:'gas',gravity:380,jump:280,ground:['#c8f0f2','#7ab8c0','#22384a'],rim:'#eaffff',dust:'#e0fafa',puff:'rgba(230,252,255,.7)',
  stairs:2160,weather:'diamond',hills:[[.5,80,'#4a8a98'],[.72,44,'#7ab8c4']],
  bits:[[300,5,40],[1000,6,200],[1500,5,40],[2240,5,140]],
  sky:{stops:[[0,'#081824'],[.4,'#245a6a'],[.75,'#7ac8d0'],[1,'#c8f0f0']],sun:[.22,.14,.022,'rgba(255,246,220,']},
  things:()=>[
    local(160,130,[['I live sideways.','Uranus rolls round the Sun on its side.']]),
    sight('uranus',450,'sideways','The sideways planet',['Uranus is tipped over by about 98 degrees.','Each pole gets about 42 years of sunlight, then 42 years of night.'],(p,t)=>{p.save();p.rotate(1.5);flag(p,t,'#7dffe0');p.restore();}),
    launcher(1000,400,(p,t)=>updraft(p,t,'#ffffff')),
    hiddenDog(1250,'tilt',cloudCover('rgba(235,252,255,.96)'),1),
    sight('uranus',1500,'cold','The coldest air',['Uranus has the coldest air of any planet, down to about −224 °C.','That’s colder than Neptune, which is even farther away.'],thermometer),
    sight('uranus',1950,'diamonds','Diamond rain?',['Scientists think it might rain diamonds deep inside.','The pressure down there could squeeze carbon into diamonds.'],diamond),
    local(2390,133,[['Shiny things keep falling on my head.','Probably nothing.']])
  ]});
giant('neptune',{name:'Neptune',mood:'gas',gravity:400,jump:285,ground:['#7aa4ff','#3a5ac8','#141c4a'],rim:'#c8dcff',dust:'#c0d4ff',puff:'rgba(200,220,255,.62)',
  stairs:2160,weather:'gale',hills:[[.5,80,'#22388a'],[.72,44,'#3a5ac0']],
  bits:[[300,5,40],[900,6,200],[1700,6,200],[2240,5,140]],
  sky:{stops:[[0,'#040822'],[.4,'#142e7a'],[.75,'#3a6ae0'],[1,'#8ab0ff']],sun:[.22,.14,.018,'rgba(255,246,220,'],storm:['#10184a',.66,.4,.16]},
  things:()=>[
    local(160,136,[['Hold on to your helmet.','The wind here goes over 2,000 km/h.']]),
    sight('neptune',450,'wind','The windiest planet',['Neptune has the fastest winds in the solar system.','Some blow faster than the speed of sound on Earth.'],(p,t)=>{line(p,[[0,0],[0,-36]],1.8,'#e8ecf6');p.fillStyle='#ff7a3c';p.beginPath();p.moveTo(0,-36);p.lineTo(22,-33+Math.sin(t*12)*2);p.lineTo(0,-28);p.fill();}),
    launcher(900,420,(p,t)=>updraft(p,t,'#ffffff')),
    hiddenDog(1150,'gust',cloudCover('rgba(210,226,255,.96)'),-1),
    sight('neptune',1400,'math','Found with math',['People worked out where Neptune was before anyone saw it.','Telescopes found it right where the math said, in 1846.'],telescope),
    launcher(1700,420,(p,t)=>updraft(p,t,'#ffffff')),
    sight('neptune',1950,'year','A very long year',['One trip around the Sun takes Neptune 165 Earth years.','Since it was found, it has gone round just once.'],(p,t)=>flag(p,t,'#ffd35c')),
    local(2390,139,[['It’s so far from the Sun, noon looks like dusk.','Bring a torch.']])
  ]});

/* ---- hook into landing, the sky and the logbook ---- */
const earlierThings=buildThings;
buildThings=function(key){
  if(WORLD_THINGS[key])return [{x:0,label:'Take off',act:async()=>takeOff(),ship:true},...WORLD_THINGS[key]()];
  return earlierThings(key);
};
const earlierSky=surfaceSky;
surfaceSky=function(time,turn){const k=WORLD_SKIES[walk.key];if(k)worldSky(k,time,turn);else earlierSky(time,turn);};
function sightsSummary(){
  return Object.entries(SIGHTS).filter(([,l])=>l.length).map(([key,l])=>WALKS[key].name+' '+sightsFound(key)+'/'+l.length).join(' · ');
}
