/* Solar Drift: every character, drawn in code. Feet at (0,0), about 40 units tall, up is -y.
   All of them take (p, ..., {t seconds, dir 1|-1, ...}) and leave the canvas as they found it. */
'use strict';
const oval=(p,x,y,rx,ry,fill,turn=0)=>{p.fillStyle=fill;p.beginPath();p.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),turn,0,tau);p.fill();};
const line=(p,points,width,color)=>{p.strokeStyle=color;p.lineWidth=width;p.lineCap='round';p.lineJoin='round';p.beginPath();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.stroke();};
const box=(p,x,y,w,h,r,fill)=>{p.fillStyle=fill;p.beginPath();p.roundRect?p.roundRect(x,y,w,h,r):p.rect(x,y,w,h);p.fill();};
const shade=(p,x,y,r,a,b)=>{const g=p.createRadialGradient(x-r*.4,y-r*.5,r*.1,x,y,r*1.25);g.addColorStop(0,a);g.addColorStop(1,b);return g;};
function helmet(p,x,y,r){
  oval(p,x,y,r,r,'rgba(176,222,255,.16)');
  p.strokeStyle='rgba(222,242,255,.8)';p.lineWidth=1.1;p.beginPath();p.arc(x,y,r,0,tau);p.stroke();
  p.strokeStyle='rgba(255,255,255,.85)';p.lineWidth=1.8;p.lineCap='round';p.beginPath();p.arc(x,y,r*.76,-2.7,-1.9);p.stroke();
}
function drawAstronaut(p,{t=0,dir=1,run=0,air=0}={}){
  p.save();p.scale(dir,1);
  const beat=t*11,step=Math.sin(beat)*run,bob=Math.abs(Math.cos(beat))*run*1.6;
  const legA=air?[4,-4]:[step*8,-Math.max(0,Math.cos(beat))*run*4],legB=air?[-5,-2]:[-step*8,-Math.max(0,-Math.cos(beat))*run*4];
  for(const [[x,y],c] of [[legB,'#a9b3cf'],[legA,'#e9eefb']]){line(p,[[0,-13-bob],[x*.5,-7+y],[x,-2.5+y]],6.4,c);box(p,x-3.5,-5+y,9,5,2.2,c==='#a9b3cf'?'#5a4a86':'#8f6bff');}
  box(p,-13,-29-bob,9,16,3.5,'#6f7ba4');box(p,-12,-26-bob,3,4,1,'#ffb45c');
  line(p,[[0,-22-bob],[-5-step*3,-16-bob],[-3-step*8,-12-bob]],4.8,'#b7c0da');
  p.fillStyle=shade(p,0,-21-bob,11,'#ffffff','#b4bedd');p.beginPath();p.ellipse(0,-20-bob,9,10,0,0,tau);p.fill();
  box(p,1,-21-bob,6,4.5,1.2,'#39466f');oval(p,3,-18.8-bob,.9,.9,'#ff7a8a');oval(p,5.4,-18.8-bob,.9,.9,'#7df0c0');
  const up=air?-10:0;line(p,[[2,-23-bob],[6+step*3,-18-bob+up*.5],[7+step*8,-13-bob+up]],4.8,'#f4f7ff');
  oval(p,1,-34-bob,11.5,11,shade(p,1,-34-bob,11,'#ffffff','#aeb9da'));
  p.fillStyle=shade(p,5,-34-bob,9,'#5a4bd0','#120d33');p.beginPath();p.ellipse(4.2,-33.6-bob,8.2,7,0,0,tau);p.fill();
  p.strokeStyle='#ffc46b';p.lineWidth=1.2;p.stroke();
  oval(p,6.6,-36.6-bob,2.6,1.5,'rgba(255,255,255,.75)',-.5);oval(p,1,-31-bob,1.6,.8,'rgba(255,130,220,.6)',-.5);
  p.restore();
}

/* Aliens share one body and change parts. w, h: body size. eyes: where they sit, [x, y, size]. */
const ALIENS={
  blorp:{name:'Blorp',w:15,h:15,a:'#b4f08a',b:'#3f9a62',eyes:[[2,-31,5.2]],stalk:true,arms:'#6cc474',wear(p){
    p.save();p.beginPath();p.ellipse(0,-15,15,15,0,0,tau);p.clip();box(p,-16,-14,32,16,0,'#e07a3f');p.restore();
    line(p,[[-7,-14],[-9,-23]],2.6,'#e07a3f');line(p,[[7,-14],[8,-23]],2.6,'#e07a3f');box(p,-1,-10,8,6,1.5,'#b4542a');line(p,[[4,-10],[6,-15]],1.8,'#d7dbe6');}},
  grutt:{name:'Old Grutt',w:12,h:19,a:'#b9b4d6',b:'#5d5687',eyes:[[0,-31,2.8],[7,-31,2.8]],brow:true,arms:'#8d86b4',wear(p,t){
    box(p,-11,-23,22,11,3,'#ffe08a');for(let i=0;i<4;i++)line(p,[[-11+i*7,-23],[-11+i*7,-12]],1,'#d86a5a');
    p.fillStyle='#f7f7ff';p.beginPath();p.ellipse(1,-37,11,5.4,0,Math.PI,0);p.fill();box(p,7,-38,11,2.4,1.2,'#5fd0c0');
    line(p,[[-3,-27],[-7,-20]],2.4,'#f2f0ff');line(p,[[5,-25],[10,-25]],2.8,'#f2f0ff');
    line(p,[[15,-19],[19,-1]],1.5,'#dfe5f2');line(p,[[19,-1],[23,-1]],2.8,'#9aa5bd');}},
  zizi:{name:'Zizi',w:14,h:16,a:'#ffc07a',b:'#df5a45',eyes:[[-4,-23,3.2],[3,-25,3.6],[9,-22,3]],tentacles:true,wear(p,t){
    box(p,-8,-15,17,13,3,'#fff7ea');line(p,[[-8,-13],[-13,-16]],1.6,'#fff7ea');line(p,[[9,-13],[13,-16]],1.6,'#fff7ea');
    box(p,-8,-39,18,9,2,'#fff');for(const x of [-6,1,8])oval(p,x,-40,5.6,5,'#fff');
    line(p,[[15,-17],[21,-29+Math.sin(t*5)*2]],1.7,'#d9b07a');line(p,[[16,-16],[24,-28+Math.sin(t*5)*2]],1.7,'#d9b07a');}},
  mimsy:{name:'Mimsy',w:9.5,h:20,a:'#ffb3df',b:'#b8509f',eyes:[[-2,-34,4],[6,-34,4]],antennae:true,arms:'#e887c2',wear(p){
    p.fillStyle='#fff3c4';p.beginPath();p.ellipse(2,-42,15,3.4,-.06,0,tau);p.fill();p.beginPath();p.ellipse(2,-43,8,6,0,Math.PI,0);p.fill();
    for(const [x,y,c] of [[-5,-14,'#3b3f5c'],[4,-18,'#5a4b7c'],[1,-9,'#2f5d68']]){line(p,[[x-3,y-2],[0,-27]],.9,'#4a3350');box(p,x-4.5,y-3,9,6.5,1.4,c);oval(p,x,y,2.2,2.2,'#bfe8ff');}}},
  pud:{name:'Captain Pud',w:10,h:10,a:'#9bd2ff',b:'#3b6fd0',eyes:[[-2,-14,3],[5,-14,3]],brow:true,arms:'#6aa6ee',wear(p,t){
    box(p,-13,-25,28,4,2,'#232a5c');p.fillStyle='#303a7c';p.beginPath();p.moveTo(-11,-25);p.quadraticCurveTo(-15,-37,0,-37);p.quadraticCurveTo(17,-37,13,-25);p.fill();
    p.fillStyle='#ffd35c';p.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?1.8:4;p.lineTo(1+Math.sin(a)*r,-30-Math.cos(a)*r);}p.fill();
    const on=Math.sin(t*9)>0;oval(p,-3,-39,3,2.6,on?'#ff5a6a':'#7a2838');oval(p,5,-39,3,2.6,on?'#27489a':'#6ab4ff');
    line(p,[[1,-9],[1,-4]],1.2,'#ffd35c');}}
};
const LOCAL_COLOURS=[['#a7f0d8','#2f8f96'],['#ffd28c','#c8663f'],['#d3b5ff','#6c48b8'],['#ff9fb0','#b43f72'],['#c9ee7e','#5d9440'],['#9ec4ff','#4361bd']];
function localLook(seed){
  const [a,b]=LOCAL_COLOURS[seed%6],count=[1,2,3,2,4,1][(seed*5+1)%6],h=10+seed*7%8,w=9+seed*5%6;
  return {name:'Local',w,h,a,b,arms:a,antennae:seed%3===0,eyes:Array.from({length:count},(_,i)=>[(i-(count-1)/2)*(count>2?5:7)+1,-h*1.45,count===1?4.6:2.8]),
    wear(p){if(seed%3===1)line(p,[[-w+1,-h*.95],[w-1,-h*.95]],3.6,['#ff6f91','#6ff3e6','#ffd35c'][seed%3]);if(seed%4===2){box(p,-5,-h*2-5,11,7,2,'#39466f');box(p,-8,-h*2,17,2.2,1,'#39466f');}}};
}
function drawAlien(p,look,{t=0,dir=1,talk=false}={}){
  if(look.draw){look.draw(p,{t,dir,talk});return;}
  const {w,h,a,b}=look,bob=Math.sin(t*2.4+w)*.9,blink=(t*1.1+w*.37)%4<.13;
  p.save();p.scale(dir,1);
  if(look.tentacles)for(let i=0;i<5;i++){const x=(i-2)*5.5;line(p,[[x*.6,-9],[x,-5],[x+Math.sin(t*3+i)*2.4,0]],4.6,i%2?b:'#f08a5c');}
  else for(const x of [-w*.42,w*.42]){line(p,[[x,-6],[x,-1.5]],4.6,b);oval(p,x+1.4,-1.3,4,2,b);}
  p.translate(0,bob);
  if(look.arms){line(p,[[-w*.8,-h*1.05],[-w-4,-h*.75+Math.sin(t*2)*1.5]],3.8,look.arms);}
  if(look.antennae)for(const x of [-3,5]){line(p,[[x,-h*1.9],[x*1.8,-h*2-8]],1.5,b);oval(p,x*1.8,-h*2-9,2.2,2.2,'#fff2a8');}
  if(look.stalk){const [x,y]=look.eyes[0];line(p,[[0,-h*1.8],[x,y]],3.6,b);}
  oval(p,0,-h,w,h,shade(p,0,-h,Math.max(w,h),a,b));
  look.wear?.(p,t);
  if(look.arms)line(p,[[w*.8,-h*1.05],[w+4.5,-h*.85-(talk?Math.abs(Math.sin(t*7))*5:0)]],3.8,look.arms);
  for(const [x,y,r] of look.eyes){
    if(look.stalk)oval(p,x,y,r+1.8,r+1.8,b);
    oval(p,x,y,r,blink?.5:r,'#fff');
    if(!blink){oval(p,x+r*.3,y+.2,r*.52,r*.56,'#1a1330');oval(p,x+r*.1,y-r*.25,r*.2,r*.2,'#fff');}
    if(look.brow)line(p,[[x-r,y-r-1.6],[x+r,y-r-.4]],1.5,'#39305a');
  }
  const my=look.stalk?-h*1.35:Math.max(...look.eyes.map(e=>e[1]+e[2]))+3.4;
  if(talk)oval(p,2.5,my,2.6,1+Math.abs(Math.sin(t*13))*2.2,'#3c1230');else{p.strokeStyle='#3c1230';p.lineWidth=1.3;p.beginPath();p.arc(2.5,my-1.5,3,.3,Math.PI-.3);p.stroke();}
  p.restore();
}

/* Dogs. coat: body colour, dark: far legs and shading. */
const DOG_LOOKS={
  rufus:{coat:'#3a3646',dark:'#1b1824',light:'#6d6684',poodle:true,len:9,size:.86,collar:'#ff5f8f',nose:'#0c0a12'},
  biscuit:{coat:'#e9bd7c',dark:'#b07f45',light:'#fff0cf',ear:'flop',len:11,size:1,collar:'#58d0c4'},
  pickles:{coat:'#a9cf8f',dark:'#5f8b5c',light:'#e7f7d2',ear:'point',len:10,size:.95,collar:'#ffd35c',eyes:3},
  moose:{coat:'#d99a66',dark:'#95592f',light:'#fbe3c4',ear:'bat',len:7,size:.68,collar:'#8f6bff'},
  noodle:{coat:'#9a5538',dark:'#62311f',light:'#e0a474',ear:'flop',len:19,size:.86,legs:.62,collar:'#ffb45c'},
  dusty:{coat:'#f0d2bd',dark:'#c08468',light:'#fff6ee',ear:'point',len:11,size:1.05,collar:'#5d8cff',patch:'#cf7a58',curl:true},
  comet:{coat:'#f2f4ff',dark:'#a9b2d8',light:'#ffffff',ear:'long',len:13,size:1,legs:1.22,collar:'#ff7a5c',patch:'#8b96c6'},
  mango:{coat:'#f2b84b',dark:'#b47a22',light:'#ffe2a0',ear:'flop',len:12,size:1,collar:'#ff5f8f'},
  blizzard:{coat:'#c9d0de',dark:'#5d6478',light:'#ffffff',ear:'point',len:12,size:1.05,collar:'#ff7a3c',mask:'#ffffff',patch:'#7d8498',curl:true},
  sunny:{coat:'#ffcf4a',dark:'#c98a1a',light:'#fff2b8',ear:'point',len:10,size:.9,collar:'#ff3b3b'},
  toast:{coat:'#c98a5a',dark:'#7a4a2a',light:'#f0c89a',ear:'flop',len:11,size:.95,collar:'#4fb3ff',patch:'#6a3a1a'},
  sizzle:{coat:'#e8a040',dark:'#a8601e',light:'#ffd88a',ear:'bat',len:7,size:.7,collar:'#7ddc93'},
  pebble:{coat:'#9a9394',dark:'#5a5456',light:'#d8d2d2',ear:'flop',len:8,size:.75,legs:.7,fat:1.35,collar:'#ffd35c'},
  ember:{coat:'#e8c440',dark:'#a8822a',light:'#fff0a0',ear:'point',len:11,size:.95,collar:'#8f6bff',patch:'#e06a2a'},
  frosty:{coat:'#eef4ff',dark:'#9fb0cc',light:'#ffffff',ear:'long',len:11,size:1,collar:'#4fb3ff',curl:true},
  magnet:{coat:'#a39585',dark:'#5e5246',light:'#d8ccbe',ear:'point',len:12,size:1,collar:'#7ddcff'},
  shadow:{coat:'#3a3440',dark:'#1a1620',light:'#6a6070',ear:'point',len:12,size:1.05,legs:1.1,collar:'#b98cff'},
  sprinkles:{coat:'#ffffff',dark:'#b8d0dc',light:'#ffffff',ear:'flop',len:9,size:.8,collar:'#ff6f91',patch:'#9fe0ff'},
  drizzle:{coat:'#c9873a',dark:'#7a4a1a',light:'#f0c080',ear:'long',len:16,size:.88,legs:.68,collar:'#7dffe0'},
  valentine:{coat:'#e8d2c0',dark:'#a88a74',light:'#ffffff',ear:'flop',len:10,size:.9,collar:'#ff5f8f',patch:'#ffffff'},
  bubbles:{coat:'#f0c8a0',dark:'#b88a5a',light:'#fff0dc',ear:'flop',len:10,size:.95,legs:.7,fat:1.6,collar:'#62c8ff'},
  halo:{coat:'#e8d6a8',dark:'#a8946a',light:'#fff6dc',ear:'long',len:11,size:.95,collar:'#b98cff',curl:true},
  tilt:{coat:'#9fe6ea',dark:'#5aa0a8',light:'#e6ffff',ear:'bat',len:9,size:.85,collar:'#ff7a3c'},
  gust:{coat:'#5b86e8',dark:'#2f4f9a',light:'#a9c4ff',ear:'long',len:13,size:1,legs:1.15,collar:'#ffd35c'},
  orbit:{coat:'#dcb98e',dark:'#a57c55',light:'#f5e0c0',ear:'flop',len:10,size:.95,legs:.75,fat:1.5,collar:'#62c8ff',mask:'#4a3630',curl:true}
};
function drawDog(p,id,{t=0,dir=1,run=0,air=0,shadow=false,bare=false,wagSpeed=1}={}){
  const d=DOG_LOOKS[id],L=d.len,tall=11*(d.legs||1),fat=d.fat||1,beat=t*13,wag=Math.sin(t*12*wagSpeed)*(run?.35:.6);
  p.save();p.scale(dir*d.size,d.size);
  const coat=shadow?'#0c0a18':d.coat,dark=shadow?'#0c0a18':d.dark,light=shadow?'#0c0a18':d.light;
  const leg=(x,phase,c)=>{const s=air?phase*3:Math.sin(beat+phase)*run*5,foot=[x+s,-Math.max(0,Math.cos(beat+phase))*run*2.5];
    line(p,[[x,-tall],[foot[0],foot[1]-1.5]],d.poodle?2.8:3.6,c);if(d.poodle)oval(p,foot[0],foot[1]-2.6,3.2,2.8,c===coat?d.poodle&&!shadow?'#4a4559':c:c);};
  leg(-L+2,2,dark);leg(L-3,4.6,dark);
  const ty=-tall-5*fat;
  if(d.curl){p.strokeStyle=coat;p.lineWidth=3.6;p.lineCap='round';p.beginPath();p.arc(-L-1,ty-4,4,1.4,5.6);p.stroke();}
  else{const tx=-L-6-Math.abs(wag)*2,tyy=ty-8+wag*5;line(p,[[-L+1,ty],[tx,tyy]],d.poodle?2.2:3.2,coat);if(d.poodle)oval(p,tx-1,tyy-1,4.2,4.2,shade(p,tx,tyy,5,light,coat));}
  oval(p,0,-tall-3*fat,L+3,6*fat,shadow?coat:shade(p,0,-tall-4,L+3,d.poodle?'#5a546c':light,coat));
  if(!shadow&&!d.poodle)oval(p,2,-tall-.4,L-1,2.6*fat,light);
  if(!shadow&&d.patch)oval(p,-3,-tall-5.5,5.5,3.2,d.patch,-.2);
  if(d.poodle)for(const [x,y,r] of [[L-2,-tall-5,7.2],[L-6,-tall-7,5.5],[L,-tall-1.5,5.2]])oval(p,x,y,r,r,shadow?coat:shade(p,x,y,r,'#645d78',coat));
  leg(-L+5,0,coat);leg(L-1,3.1,coat);
  const hx=L+5,hy=-tall-11*(fat>1?1.1:1)+Math.sin(t*3)*.5;
  if(!shadow)line(p,[[L-1,-tall-8],[L+4,-tall-4]],2.4,d.collar);
  const ear=(x,c)=>{
    if(d.ear==='point'||d.ear==='bat'){const k=d.ear==='bat'?1.6:1;p.fillStyle=c;p.beginPath();p.moveTo(x-3.4*k,hy-3);p.lineTo(x-1.5*k,hy-12*k);p.lineTo(x+3*k,hy-4);p.fill();}
    else if(d.ear==='flop')oval(p,x-4,hy+1.5,3,6.4,c,.25);
    else if(d.ear==='long')oval(p,x-6.5,hy-1+run*-2,8,2.8,c,-.35-run*.25);
  };
  ear(hx+2.5,dark);
  oval(p,hx,hy,7.4,7,shadow?coat:shade(p,hx,hy,7.4,d.poodle?'#4d475c':light,coat));
  oval(p,hx+6,hy+2.2,d.poodle?5.6:4.8,d.poodle?2.5:3.3,d.mask&&!shadow?d.mask:d.poodle?coat:light);
  oval(p,hx+(d.poodle?11:10),hy+1,1.9,1.6,shadow?coat:d.nose||'#231726');
  if(d.poodle){
    for(const [x,y,r] of [[-2,-8,5.4],[3,-8.6,4.8],[-5,-5,4.4],[.4,-11,4.4]])oval(p,hx+x,hy+y,r,r,shadow?coat:shade(p,hx+x,hy+y,r,'#716988',coat));
    for(const [y,r] of [[0,4],[4,4.6],[8,4]])oval(p,hx-6,hy+y,r,r,shadow?coat:shade(p,hx-6,hy+y,r,'#645d78','#2a2634'));
  }else ear(hx,coat);
  if(!shadow){
    const blink=(t+L)%3.7<.12;
    for(const [x,y] of d.eyes===3?[[0,-3],[4,-3.4],[2,-6.6]]:[[2.6,-1.4]]){oval(p,hx+x,hy+y,d.poodle?2.1:1.9,blink?.3:2.1,d.poodle?'#f4e9d8':'#1b1220');if(d.poodle&&!blink)oval(p,hx+x+.4,hy+y,1.5,1.6,'#120d18');if(!blink)oval(p,hx+x+.7,hy+y-.8,.7,.7,'#fff');}
    if(run<.2||Math.sin(t*4)>0){oval(p,hx+6.5,hy+6.2+Math.sin(t*9)*.5,1.7,2.6,'#ff8aa6');}
  }
  if(!shadow&&!bare)helmet(p,hx+1.5,hy-1.5,d.ear==='bat'?17:14.5);
  p.restore();
}
function drawVan(p,t){
  p.save();p.translate(0,Math.sin(t*1.7)*1.5);p.rotate(-.08+Math.sin(t*.9)*.03);
  for(let i=0;i<5;i++){const k=(t*.45+i/5)%1;oval(p,-30-k*16,-34-k*34,4+k*10,4+k*9,'rgba(190,185,215,'+(.45*(1-k))+')');}
  box(p,-34,-32,64,25,7,'#f07f5c');box(p,-34,-20,64,13,5,'#fff0d6');box(p,-32,-21,60,2.4,0,'#5fd0c0');
  box(p,8,-29,17,9,3,'#8fe0ff');box(p,-26,-29,13,8,2.5,'#34406e');box(p,-9,-29,13,8,2.5,'#34406e');
  for(const x of [-20,17]){oval(p,x,-5,8,3.4,'#39466f');oval(p,x,-4,5.6,2,'#9a6bff');}
  box(p,-22,-38,30,5,2,'#8a5d3b');oval(p,-16,-41,5,4,'#7de0a0');box(p,-8,-43,10,6,1,'#d9b07a');
  if(Math.sin(t*6)>0)oval(p,30,-16,3,3,'#ffd35c');oval(p,29,-25,2,2,'#fff');
  p.restore();
}
function drawPatrol(p,t){
  oval(p,0,-12,32,9,'#2c3880');oval(p,0,-14,32,8,shade(p,0,-14,30,'#dfe8ff','#7184cf'));
  for(let i=0;i<5;i++)oval(p,-22+i*11,-10,2.4,1.8,Math.sin(t*7+i)>0?'#ff5a6a':'#6ab4ff');
  p.save();p.translate(0,-15);p.scale(.6,.6);drawAlien(p,ALIENS.pud,{t});p.restore();
  p.fillStyle='rgba(170,220,255,.2)';p.beginPath();p.ellipse(0,-17,17,22,0,Math.PI,0);p.fill();p.strokeStyle='rgba(225,242,255,.8)';p.lineWidth=1;p.stroke();
}
function drawPod(p,t){
  oval(p,0,-12,24,8,'#8a3f7c');oval(p,0,-14,24,7,shade(p,0,-14,22,'#ffd1ec','#c45aa8'));
  p.save();p.translate(0,-15);p.scale(.66,.66);drawAlien(p,ALIENS.mimsy,{t});p.restore();
  p.fillStyle='rgba(255,210,240,.16)';p.beginPath();p.ellipse(0,-16,17,32,0,Math.PI,0);p.fill();p.strokeStyle='rgba(255,235,248,.8)';p.lineWidth=1;p.stroke();
  if(t%2.6<.12)oval(p,10,-28,16,16,'rgba(255,255,255,.75)');
}
function drawLostDog(p,id,t){
  p.save();p.translate(0,-22);p.rotate(Math.sin(t*.8)*.5+(id==='orbit'?2.6:0));
  p.save();p.translate(-3,12);drawDog(p,id,{t,air:1,bare:true});p.restore();
  helmet(p,0,0,27);p.restore();
}
// A face for the speech bubble: an alien, a dog or a plain sign.
function drawPortrait(p,who,t,talking,size){
  p.save();p.clearRect(0,0,size,size);p.fillStyle=shade(p,size/2,size/2,size*.6,'#4b3590','#141033');p.fillRect(0,0,size,size);
  if(ALIENS[who]){const look=ALIENS[who],s=size/({pud:46,blorp:46,grutt:47,zizi:52,mimsy:56}[who]||look.portrait||50);p.translate(size*.46,size*.97);p.scale(s,s);drawAlien(p,look,{t,talk:talking});}
  else if(typeof who==='number'){p.translate(size*.48,size*.95);p.scale(size/42,size/42);drawAlien(p,localLook(who),{t,talk:talking});}
  else if(DOG_LOOKS[who]){const d=DOG_LOOKS[who],s=size/(30+d.len*1.6)/d.size;p.translate(size*.40,size*.90);p.scale(s,s);drawDog(p,who,{t,bare:true});}
  else{p.translate(size/2,size*.92);p.scale(size/46,size/46);line(p,[[0,0],[0,-20]],3.4,'#b98a5a');box(p,-17,-38,34,21,3,'#e6bd83');for(const y of [-32,-27,-22])line(p,[[-11,y],[y===-22?3:11,y]],2,'#7d5733');}
  p.restore();
}
