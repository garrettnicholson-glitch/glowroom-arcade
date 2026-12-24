/* Solar Drift: Earth you can walk around. Eight wonders to find, people to meet, two hidden dogs.
   Going round the globe from the landing pad: a small town, a stone circle, the desert and the pyramids,
   the jungle and a giant waterfall, a beach on the reef, a snowy mountain, the Great Wall, and a redwood forest. */
'use strict';
const EARTH_WONDERS=[{id:'stonehenge',name:'Stonehenge'},{id:'pyramid',name:'the Great Pyramid'},{id:'amazon',name:'the Amazon'},{id:'falls',name:'Angel Falls'},
  {id:'reef',name:'the Great Barrier Reef'},{id:'everest',name:'Mount Everest'},{id:'wall',name:'the Great Wall'},{id:'sequoia',name:'the giant sequoias'}];
const WONDER_COUNT=EARTH_WONDERS.length;
const SIGHTS={earth:EARTH_WONDERS.map(w=>({...w,full:w.id}))};

/* ---- people ---- */
const SKINS=['#f6d2b8','#e8b48f','#c98b62','#9a6340','#6e4429','#f1c7a3'];
const HAIRS=['#2a1d18','#5a3a22','#c9853a','#e8d28a','#1c1c2a','#8a4a2a','#d9d9e0'];
const SHIRTS=['#ff6f91','#4fb3ff','#ffd35c','#7ddc93','#b98cff','#ff9a5c','#f4f2ff'];
function drawPerson(p,L,{t=0,dir=1,talk=false}={}){
  const size=L.size||1,seed=L.seed||0,bob=Math.sin(t*2.2+seed)*.6,blink=(t*1.1+seed)%4<.12,shoes=L.shoes||'#3a2f3f';
  p.save();p.scale(dir*size,size);
  if(L.board){p.save();p.translate(-11,-20);p.rotate(-.12);oval(p,0,0,4.5,23,L.board);line(p,[[0,-20],[0,20]],1.2,'#ffffffaa');p.restore();}
  line(p,[[-3.5,-15],[-4,-2]],4.8,L.pants);line(p,[[3.5,-15],[4,-2]],4.8,L.pants);
  box(p,-8,-3.2,7.5,3.6,1.6,shoes);box(p,1,-3.2,8,3.6,1.6,shoes);
  p.translate(0,bob);
  if(L.style==='long')oval(p,-2.5,-35,9.5,11.5,L.hair);
  line(p,[[-6,-27],[-9.5,-17]],4,L.shirt);oval(p,-9.5,-16.5,2.2,2.2,L.skin);
  box(p,-8.5,-31,17,18,5.5,L.shirt);
  if(L.puffy)for(const y of [-26,-20])line(p,[[-8,y],[8,y]],1.2,'#00000026');
  if(L.vest)box(p,-8.5,-31,6,17,3,L.vest);
  const wave=talk?Math.abs(Math.sin(t*7))*5:0;
  line(p,[[6,-27],[10.5,-19-wave]],4,L.shirt);oval(p,10.5,-18.5-wave,2.3,2.3,L.skin);
  oval(p,0,-39,8.8,8.8,shade(p,0,-39,9,'#ffffff40',L.skin));oval(p,0,-39,8.8,8.8,L.skin);
  const hairTop=()=>{p.fillStyle=L.hair;p.beginPath();p.ellipse(0,-42,9.4,6.8,0,Math.PI,0);p.fill();oval(p,-6.5,-39.5,3.2,5,L.hair);};
  if(L.style==='curly')for(const [x,y] of [[-7,-41],[-4,-46],[1,-47.5],[6,-45],[8,-41],[-8,-36]])oval(p,x,y,4.2,4.2,L.hair);
  else if(L.style!=='bald')hairTop();
  if(L.style==='bun')oval(p,-6.5,-48,3.8,3.8,L.hair);
  const eyes=()=>{for(const x of [2.4,6.4])oval(p,x,-39.5,1.25,blink?.25:1.5,'#1d1424');};
  if(L.hat!=='box')eyes();
  oval(p,6.8,-36.4,1.7,1,'rgba(255,110,110,.35)');
  if(talk)oval(p,4.6,-35,1.7,.6+Math.abs(Math.sin(t*13))*1.3,'#5a1d2a');
  else{p.strokeStyle='#5a1d2a';p.lineWidth=1.1;p.beginPath();p.arc(4.6,-36.4,2,.3,Math.PI-.3);p.stroke();}
  if(L.hat==='ranger'){oval(p,0,-45,13.5,2.8,'#b88f4c');box(p,-6.5,-53,13,8.5,3,'#c9a15a');box(p,-6.5,-47.5,13,2,0,'#6b4a2a');}
  else if(L.hat==='safari'){p.fillStyle='#e6d6a8';p.beginPath();p.ellipse(0,-45,9.6,8,0,Math.PI,0);p.fill();oval(p,0,-45,13,2.4,'#d8c48e');}
  else if(L.hat==='beanie'){p.fillStyle=L.hatColour||'#ff6f61';p.beginPath();p.ellipse(0,-43,9.6,8,0,Math.PI,0);p.fill();box(p,-9.6,-44.5,19.2,3.4,1.5,'#ffffff');oval(p,0,-52,3,3,'#ffffff');
    if(L.goggles){box(p,0,-45.5,10,4,2,'#3a4a6a');box(p,1.5,-44.8,7,2.6,1.3,'#9fe0ff');}}
  else if(L.hat==='cap'){p.fillStyle=L.hatColour||'#4f7cff';p.beginPath();p.ellipse(0,-43,9.6,7.4,0,Math.PI,0);p.fill();box(p,5,-44.5,9,2.6,1.3,L.hatColour||'#4f7cff');}
  else if(L.hat==='box'){
    box(p,-10.5,-50,21,20,3.5,'#d4a466');for(const x of [-7,-1])line(p,[[x,-49],[x+3,-49]],1,'#a97a3c');
    box(p,-1,-45,10,9,2.5,'rgba(150,215,255,.75)');eyes();line(p,[[-2,-50],[-5,-58]],1.3,'#8a8f9c');oval(p,-5,-59,2,2,'#ff6f61');
  }
  if(L.cape){p.fillStyle=L.cape;p.beginPath();p.moveTo(-7,-30);p.quadraticCurveTo(-17,-18+Math.sin(t*3)*2,-13,-9);p.lineTo(-6,-13);p.fill();}
  p.restore();
}
function personLook(seed){
  const pick=(list,k)=>list[(seed*k+3)%list.length];
  return {seed,skin:pick(SKINS,5),hair:pick(HAIRS,3),shirt:pick(SHIRTS,7),pants:['#3b4a7a','#5b4636','#2f3340','#6a5a8c'][seed%4],
    style:['short','long','curly','bun','short','bald'][seed%6],hat:seed%5===2?'cap':null,hatColour:pick(SHIRTS,2)};
}
const PEOPLE={
  ollie:{name:'Ollie',look:{seed:1,size:.78,skin:SKINS[1],hair:HAIRS[2],shirt:'#4fb3ff',pants:'#3b4a7a',style:'short',hat:'box',cape:'#ff6f61'},portrait:40},
  ada:{name:'Dr Ada',look:{seed:2,skin:SKINS[3],hair:HAIRS[0],shirt:'#d8c48e',vest:'#a8875a',pants:'#7a6646',style:'bun',hat:'safari'}},
  kai:{name:'Kai',look:{seed:3,skin:SKINS[2],hair:HAIRS[3],shirt:'#ffd35c',pants:'#4fb3ff',style:'curly',board:'#ff6f91',shoes:SKINS[2]}},
  pemba:{name:'Pemba',look:{seed:4,skin:SKINS[2],hair:HAIRS[4],shirt:'#ff7a3c',pants:'#2f3340',style:'short',hat:'beanie',hatColour:'#4f7cff',goggles:true,puffy:true}},
  june:{name:'Ranger June',look:{seed:5,skin:SKINS[0],hair:HAIRS[5],shirt:'#4f8a4c',pants:'#6b5a3a',style:'long',hat:'ranger'}},
  gardener:{name:'Gardener',look:{seed:6,skin:SKINS[4],hair:HAIRS[6],shirt:'#7ddc93',pants:'#5b4636',style:'bald',hat:'cap',hatColour:'#ffd35c'}},
  explorer:{name:'Explorer',look:{seed:7,skin:SKINS[5],hair:HAIRS[1],shirt:'#c9b27a',pants:'#5b4636',style:'short',hat:'safari'}}
};
for(const [key,who] of Object.entries(PEOPLE))ALIENS[key]={name:who.name,portrait:who.portrait||52,draw:(p,o)=>drawPerson(p,who.look,o)};
ALIENS.zorp={...localLook(9),name:'Zorp'};

/* ---- scenery, drawn in code. Feet at (0,0), up is -y. ---- */
function jungleTree(p,t,h,k){
  line(p,[[0,0],[1.5,-h*.5],[-1,-h]],7,'#6b4a2e');
  for(let i=0;i<3;i++){const y=-h*(.45+i*.12),x=(i%2?6:-6);line(p,[[0,y],[x*2.4,y-8]],2,'#5a3e26');}
  const leaves=['#2f8f4a','#3fa85a','#1f6e3c'];
  for(let i=0;i<7;i++){const a=i*.9+k,r=h*.28;oval(p,Math.cos(a)*r*.9,-h-Math.sin(a)*r*.5+Math.sin(t*1.2+i)*.8,r*.62,r*.48,leaves[i%3]);}
  for(let i=0;i<3;i++){const x=-h*.22+i*h*.2;line(p,[[x,-h+4],[x+Math.sin(t+i)*2,-h*.45+i*6]],1.4,'#4f9a3a');}
}
function palm(p,t,h){
  p.strokeStyle='#8a6a3e';p.lineWidth=5;p.lineCap='round';p.beginPath();p.moveTo(0,0);p.quadraticCurveTo(6,-h*.5,2,-h);p.stroke();
  for(let i=0;i<6;i++){const a=-Math.PI*.95+i*Math.PI/5.2,sway=Math.sin(t*1.6+i)*.05;p.strokeStyle=i%2?'#2f9e4f':'#3fbf62';p.lineWidth=3.6;p.beginPath();p.moveTo(2,-h);p.quadraticCurveTo(2+Math.cos(a+sway)*16,-h+Math.sin(a+sway)*14-6,2+Math.cos(a+sway)*26,-h+Math.sin(a+sway)*10+6);p.stroke();}
  oval(p,0,-h+3,2.6,2.6,'#6b4a2a');oval(p,4,-h+4,2.4,2.4,'#6b4a2a');
}
function pine(p,h,snow){
  box(p,-2.5,-8,5,9,1,'#6b4a2e');
  for(let i=0;i<3;i++){const w=h*(.42-i*.1),y=-8-i*h*.26;p.fillStyle=['#1f6e4c','#24805a','#2b9466'][i];p.beginPath();p.moveTo(-w,y);p.lineTo(0,y-h*.42);p.lineTo(w,y);p.fill();
    if(snow){p.fillStyle='#ffffff';p.beginPath();p.moveTo(-w*.45,y-h*.24);p.lineTo(0,y-h*.42);p.lineTo(w*.45,y-h*.24);p.fill();}}
}
function sequoia(p,t,h){
  p.fillStyle='#9a4a2e';p.beginPath();p.moveTo(-15,0);p.quadraticCurveTo(-8,-h*.2,-6,-h);p.lineTo(6,-h);p.quadraticCurveTo(8,-h*.2,15,0);p.fill();
  for(let i=0;i<5;i++)line(p,[[-8+i*4,-4],[-4+i*2,-h*.85]],1,'#6e2f1c');
  for(let i=0;i<5;i++){const y=-h*(.62+i*.08),w=26-i*3;oval(p,(i%2?5:-5),y,w,10,['#1f5a3c','#26704a','#1a4d33'][i%3]);}
  oval(p,0,-h-6,14,12,'#26704a');
}
function house(p,wall,roof,flip){
  box(p,-20,-30,40,30,2,wall);p.fillStyle=roof;p.beginPath();p.moveTo(-25,-29);p.lineTo(0,-50);p.lineTo(25,-29);p.fill();
  box(p,flip?9:-15,-34-12,5,10,1,'#7a5a4a');box(p,-5,-17,10,17,2,'#7a4a3a');oval(p,3,-8,1,1,'#ffd35c');
  for(const x of [-16,8])box(p,x,-24,9,8,1.5,'#bfe6ff');
}
function pyramids(p,t){
  const side=(x,w,h,a,b)=>{p.fillStyle=a;p.beginPath();p.moveTo(x-w,0);p.lineTo(x,-h);p.lineTo(x+w*.2,0);p.fill();p.fillStyle=b;p.beginPath();p.moveTo(x+w*.2,0);p.lineTo(x,-h);p.lineTo(x+w,0);p.fill();
    for(let i=1;i<7;i++){const y=-h*i/7,k=1-i/7;line(p,[[x-w*k,y],[x+w*k,y]],.8,'rgba(120,80,30,.35)');}};
  side(92,50,66,'#e3bf78','#c49550');side(0,86,118,'#efcd86','#c99a52');
}
function camel(p,t){
  const step=Math.sin(t*2)*2;for(const [x,d] of [[-12,1],[-6,-1],[8,1],[14,-1]])line(p,[[x,-16],[x+step*d,0]],3,'#b8874e');
  oval(p,0,-21,17,8,'#c99a5c');oval(p,-3,-29,8,6,'#c99a5c');line(p,[[14,-22],[20,-36]],5,'#c99a5c');oval(p,23,-37,6,4,'#c99a5c');oval(p,25,-38.5,1,1,'#2a1d18');
}
function kapok(p,t){
  for(const [x,w] of [[-26,1],[26,-1]]){p.fillStyle='#7a5a3a';p.beginPath();p.moveTo(x,0);p.quadraticCurveTo(x*.4,-8,x*.25,-38);p.lineTo(0,-20);p.fill();}
  box(p,-11,-150,22,150,6,'#8a6644');for(let i=0;i<5;i++)line(p,[[-6+i*3,-10],[-5+i*3,-140]],1,'#6e4e32');
  for(let i=0;i<9;i++){const a=i*.8,r=48;oval(p,Math.cos(a)*r,-160-Math.sin(a)*r*.32+Math.sin(t+i)*.8,32,17,['#2f8f4a','#3fa85a','#1f6e3c'][i%3]);}
  oval(p,0,-172,40,20,'#3fa85a');
  for(let i=0;i<4;i++)line(p,[[-40+i*26,-150],[-38+i*26+Math.sin(t+i)*3,-80+i*8]],1.5,'#4f9a3a');
}
function parrot(p,t){
  line(p,[[-16,-2],[18,-2]],3,'#5a3e26');p.save();p.translate(2,-4);p.rotate(Math.sin(t*2)*.06);
  oval(p,0,-7,4.5,7,'#ff3b3b');oval(p,0,-15,4,4,'#ff3b3b');oval(p,-2,-6,3,6,'#3b7bff');line(p,[[0,0],[-2,9]],2.5,'#3bbf6a');
  oval(p,1.6,-15.5,1,1,'#fff');p.fillStyle='#ffd35c';p.beginPath();p.moveTo(3.5,-15);p.lineTo(7,-13);p.lineTo(3.5,-12);p.fill();p.restore();
}
function waterfall(p,t){
  p.fillStyle='#5f6a5a';p.beginPath();p.moveTo(-46,0);p.lineTo(-40,-150);p.lineTo(-10,-170);p.lineTo(18,-160);p.lineTo(30,0);p.fill();
  oval(p,-12,-168,30,8,'#3fa85a');
  box(p,-14,-164,14,164,3,'#8fd7ff');
  p.strokeStyle='rgba(255,255,255,.85)';p.lineWidth=1.6;
  for(let i=0;i<9;i++){const k=((t*.9+i/9)%1)*160;line(p,[[-11+i%3*4,-164+k],[-11+i%3*4,-152+k]],1.6,'rgba(255,255,255,.8)');}
  for(let i=0;i<4;i++){const k=(t*.5+i/4)%1;oval(p,-7+(i-1.5)*8,-4-k*14,7+k*8,4+k*5,'rgba(235,250,255,'+(.5*(1-k))+')');}
}
function lighthouse(p,t){
  p.fillStyle='#f4f2ff';p.beginPath();p.moveTo(-11,0);p.lineTo(-7,-88);p.lineTo(7,-88);p.lineTo(11,0);p.fill();
  for(let i=0;i<3;i++){const y=-14-i*28,w=11-(i*28+14)/88*4;box(p,-w,y-8,w*2,9,0,'#ff5a5a');}
  box(p,-9,-98,18,11,2,'#39466f');oval(p,0,-92,4,4,'#fff3a8');p.fillStyle='#ff5a5a';p.beginPath();p.moveTo(-10,-98);p.lineTo(0,-108);p.lineTo(10,-98);p.fill();
  const a=Math.sin(t*1.2);p.fillStyle='rgba(255,243,168,.22)';p.beginPath();p.moveTo(0,-92);p.lineTo(70*a,-104);p.lineTo(70*a,-80);p.fill();
}
function umbrella(p){
  line(p,[[0,0],[0,-34]],1.6,'#dfe3f2');for(let i=0;i<5;i++){p.fillStyle=i%2?'#ffffff':'#ff6f91';p.beginPath();p.moveTo(0,-36);p.arc(0,-34,20,Math.PI+i*Math.PI/5,Math.PI+(i+1)*Math.PI/5);p.fill();}
  box(p,6,-2,22,3,1,'#4fb3ff');
}
function reef(p,t){
  for(const [x,h,c] of [[-30,18,'#ff7aa8'],[-14,26,'#ffb45c'],[4,20,'#ff5f8f'],[20,30,'#b98cff'],[34,16,'#ffd35c']]){
    line(p,[[x,0],[x,-h]],3.4,c);line(p,[[x,-h*.5],[x+6,-h*.8]],2.6,c);line(p,[[x,-h*.6],[x-5,-h]],2.6,c);oval(p,x,-h,3,3,c);
  }
  for(let i=0;i<3;i++){const x=Math.sin(t*.8+i*2)*30,y=-12-i*7;p.save();p.translate(x,y);p.scale(Math.cos(t*.8+i*2)>0?1:-1,1);oval(p,0,0,5,3,['#ffb45c','#4fd2ff','#ffd35c'][i]);p.fillStyle=['#ff8a3c','#2fa8e0','#e0b030'][i];p.beginPath();p.moveTo(-4,0);p.lineTo(-8,-3);p.lineTo(-8,3);p.fill();p.restore();}
}
function stones(p){
  const grey=['#a9a6b8','#8f8ca2','#b8b5c6'];
  for(const [x,h] of [[-46,26],[-26,34],[-10,36],[10,36],[28,32],[46,24]])box(p,x-5,-h,10,h,2,grey[Math.abs(x)%3]);
  box(p,-30,-40,26,6,2,'#9a97ad');box(p,6,-40,28,6,2,'#a3a0b6');box(p,-2,-14,22,5,2,'#8f8ca2');
}
function tent(p){p.fillStyle='#ffb45c';p.beginPath();p.moveTo(-18,0);p.lineTo(0,-22);p.lineTo(18,0);p.fill();p.fillStyle='#c97a2a';p.beginPath();p.moveTo(-3,0);p.lineTo(0,-16);p.lineTo(4,0);p.fill();}
function summit(p,t){
  line(p,[[0,0],[0,-34]],1.8,'#dfe3f2');
  for(let i=0;i<6;i++){const x=i*7,y=-32+i*5+Math.sin(t*3+i)*.8;box(p,x,y,5,6,1,['#4f7cff','#ffffff','#ff5a5a','#7ddc93','#ffd35c','#4f7cff'][i]);}
  line(p,[[0,-32],[42,-4]],.8,'#ffffffaa');
}
function flowers(p,t){for(let i=0;i<7;i++){const x=-24+i*8;line(p,[[x,0],[x+Math.sin(t+i),-8-i%3*3]],1.2,'#3f9a4a');oval(p,x+Math.sin(t+i),-9-i%3*3,2.2,2.2,['#ff6f91','#ffd35c','#ffffff','#b98cff'][i%4]);}}
function fernCover(p,t){for(let i=0;i<9;i++){const a=-Math.PI+i*Math.PI/8,sway=Math.sin(t*1.5+i)*.04;line(p,[[0,0],[Math.cos(a+sway)*22,-6+Math.sin(a+sway)*22]],4.2,i%2?'#2f9e4f':'#3fbf62');}oval(p,0,-4,18,8,'#2a8a44');}
function driftCover(p){p.fillStyle=shade(p,0,-10,26,'#ffffff','#c9d6ee');p.beginPath();p.moveTo(-30,2);p.quadraticCurveTo(-24,-22,0,-24);p.quadraticCurveTo(22,-22,28,2);p.fill();oval(p,-8,-16,6,3,'rgba(255,255,255,.8)');}

/* ---- the world ---- */
const WALL_TOP=48, TOWER_TOP=94;
WALKS.earth={
  name:'Earth',mood:'earth',gravity:520,jump:288,ground:['#9a7650','#6b4d33','#2e2433'],rim:'#5fcf5f',dustColour:'#e2d3a8',
  height:x=>4*Math.sin(x*tau/BASE_LAP*8)+3*Math.sin(x*tau/BASE_LAP*21)+bump(x,655,220,18)+bump(x,1800,400,212)-bump(x,1450,300,40),
  ledges:[[2078,72,WALL_TOP],[2152,72,WALL_TOP],[2222,46,TOWER_TOP]],
  hills:[[.5,92,'#86b8de'],[.72,48,'#5d9a6c']],
  bits:[[255,6,46],[655,7,150],[1000,6,56],[1180,6,190],[1800,8,258],[2152,6,90]],
  bands:[[470,780,'#f0d08a'],[830,1270,'#2f9e4f'],[1290,1625,'#f6e3a8'],[1640,1990,'#f6f9ff']],
  ledge(p,wide,alt){
    const top=alt===TOWER_TOP;
    box(p,-wide/2,-1,wide,alt+8,2,top?'#b29a70':'#c2ab80');
    for(let y=8;y<alt;y+=10)line(p,[[-wide/2+2,y],[wide/2-2,y]],.8,'rgba(90,60,30,.35)');
    for(let x=-wide/2;x<wide/2-4;x+=11)box(p,x,-8,7,8,1,top?'#a68e64':'#b8a176');
    if(top){box(p,-6,alt*.55,12,18,5,'#5a4430');p.fillStyle='#8a3a2a';p.beginPath();p.moveTo(-wide/2-4,-8);p.lineTo(0,-30);p.lineTo(wide/2+4,-8);p.fill();}
  },
  under(spot,s,t){earthBands(spot,s);earthSea(spot,.95,t);},
  over(spot,s,t){earthSea(spot,.38,t);}
};
function earthBands(spot,s){
  const w=WALKS.earth;ctx.lineCap='butt';ctx.lineJoin='round';
  for(const [a,b,colour] of w.bands){
    if(Math.abs(arc((a+b)/2,walk.x))>(b-a)/2+1.8*GLOBE)continue;
    ctx.beginPath();for(let x=a;x<=b;x+=5){const [px,py]=spot(x,w.height(x)-3);x===a?ctx.moveTo(px,py):ctx.lineTo(px,py);}
    ctx.strokeStyle=colour;ctx.lineWidth=12*s;ctx.stroke();
  }
}
const SEA_LINE=-7;
let seaEdge=null;
function earthSea(spot,alpha,t){
  const h=WALKS.earth.height;
  if(!seaEdge){let a=1450,b=1450;while(h(a-2)<SEA_LINE)a-=2;while(h(b+2)<SEA_LINE)b+=2;seaEdge=[a,b];}
  const [a,b]=seaEdge;if(Math.abs(arc(1450,walk.x))>2*GLOBE)return;
  const wave=x=>SEA_LINE+(ship.reduced?0:1.6*Math.sin(x*.08+t*2.2));
  ctx.beginPath();for(let x=a;x<=b;x+=4){const [px,py]=spot(x,Math.max(wave(x),h(x)));x===a?ctx.moveTo(px,py):ctx.lineTo(px,py);}
  for(let x=b;x>=a;x-=4){const [px,py]=spot(x,h(x)-2);ctx.lineTo(px,py);}
  ctx.closePath();ctx.fillStyle='rgba(38,150,225,'+alpha+')';ctx.fill();
  if(alpha<.5){ctx.beginPath();for(let x=a+6;x<=b-6;x+=4){const [px,py]=spot(x,wave(x));x===a+6?ctx.moveTo(px,py):ctx.lineTo(px,py);}ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=2;ctx.stroke();}
}
function earthSky(time,turn){
  const g=ctx.createLinearGradient(0,0,0,height);
  for(const [at,c] of [[0,'#2d6fd6'],[.42,'#5aa8f5'],[.7,'#a9dcff'],[.9,'#fff0cf']])g.addColorStop(at,c);
  ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
  const R=Math.min(width,height)*.06,sx=width*.24+Math.sin(turn)*width*.16,sy=height*.17;
  for(const [k,a] of [[4.2,.10],[2.4,.18],[1.4,.4],[1,1]])oval(ctx,sx,sy,R*k,R*k,'rgba(255,246,200,'+a+')');
  const mx=width*.8-Math.sin(turn+.8)*width*.14,my=height*.12;oval(ctx,mx,my,R*.5,R*.5,'rgba(255,255,255,.75)');oval(ctx,mx-R*.15,my-R*.1,R*.12,R*.12,'rgba(200,205,225,.6)');
  const drift=ship.reduced?0:time*.006;
  for(let i=0;i<7;i++){
    const span=width*1.6,x=((i*span/7+turn*50*(1+i%3*.5)+drift*(1+i%2*.6))%span+span)%span-width*.3,y=height*(.07+((i*.29)%.3)),k=Math.min(width,height)*(.035+(i%3)*.012);
    ctx.globalAlpha=.9;for(const [dx,dy,r] of [[0,0,1],[1.1,.2,.8],[-1,.25,.75],[.4,-.45,.8],[-.4,-.3,.7]])oval(ctx,x+dx*k,y+dy*k,r*k*1.1,r*k*.75,'#ffffff');ctx.globalAlpha=1;
  }
  ctx.strokeStyle='#26314f';ctx.lineWidth=1.6;
  for(let i=0;i<3;i++){const x=((drift*6+i*90+turn*40)%(width+120))-60,y=height*.22+i*14+Math.sin(time*.003+i)*4,f=Math.sin(time*.012+i)*3;ctx.beginPath();ctx.moveTo(x-7,y-f);ctx.lineTo(x,y);ctx.lineTo(x+7,y-f);ctx.stroke();}
}

/* ---- what is out there ---- */
function wonder(x,id,title,lines,draw,alt){
  return {x,alt,label:'Look',draw,mark:()=>!ship.wonders.includes(id),async act(){
    const fresh=!ship.wonders.includes(id);
    if(fresh){ship.wonders.push(id);save();sound('scan');}
    await talk(title,[...lines,fresh?'+'+WONDER_POINTS+' points. Wonders found: '+ship.wonders.length+' of '+WONDER_COUNT+'.':'Still amazing.']);
  }};
}
function person(x,key,lines,mark){
  return {x,npc:true,label:'Talk',mark,draw(p,t){drawPerson(p,PEOPLE[key].look,{t,dir:this.dir||1,talk:talking?.who===key});},
    act:typeof lines==='function'?lines:()=>talk(key,lines[Math.floor(Math.random()*lines.length)])};
}
const deco=(x,draw)=>({x,draw});
async function meetOllie(){
  const stage=questStage('moonrock');
  if(stage===DONE){await talk('ollie',[['My Moon rock is on my shelf.','Next to my second-best rock.'],['When I grow up I’m going to space.','Can I borrow your ship? Kidding. Mostly.']][Math.floor(Math.random()*2)]);return;}
  if(takeItem('moonrock')){await talk('ollie',['A REAL Moon rock?! It’s so grey!','Best day ever. You’re the best astronaut.']);finishQuest('moonrock');return;}
  if(stage===1){await talk('ollie',['Any rock from the Moon. Even a small one.','Look near the big crater!']);return;}
  const pick=await talk('ollie',['Whoa! A real astronaut!','I collect rocks. But Earth rocks are boring.','Could you bring me one from the Moon?'],['Sure thing','Maybe later']);
  if(pick===0)startQuest('moonrock');
}
function earthThings(shipThing){
  const h=WALKS.earth.height;
  return [shipThing,
    deco(70,(p,t)=>flowers(p,t)),
    deco(108,p=>house(p,'#bfe0ff','#4f7cff',false)),
    person(146,'ollie',meetOllie,()=>questStage('moonrock')!==DONE&&(questStage('moonrock')!==1||hasItem('moonrock'))),
    deco(190,p=>house(p,'#fff0b8','#ff6f61',true)),
    person(232,'gardener',[['Welcome to Earth! Mind the bees.','A lot of our food needs them.'],['Plants turn sunlight into food.','I just water them and take the credit.']]),
    deco(285,p=>jungleTree(p,0,54,1)),
    wonder(335,'stonehenge','Stonehenge',['People raised these huge stones about 4,500 years ago.','Some came from Wales, over 200 km away.'],stones),
    {x:392,npc:true,label:'Talk',draw(p,t){drawAlien(p,ALIENS.zorp,{t,dir:this.dir||1,talk:talking?.who==='zorp'});},
      act:()=>talk('zorp',[['Is this a landing pad? I’ve been waiting for ages.','Nobody has come. Very rude planet.'],['Humans built this with ropes and logs.','No lasers! I’m honestly impressed.']][Math.floor(Math.random()*2)])},
    deco(505,(p,t)=>palm(p,t,52)),
    person(560,'ada',[['Each block weighs as much as a car or two.','Nobody used aliens. I checked. No offence.'],['The Sphinx is just around the corner.','Well. Around the planet. It’s small here.']]),
    wonder(642,'pyramid','The Great Pyramid',['Built about 4,500 years ago, out of more than two million blocks.','For nearly 4,000 years nothing people built was taller.'],pyramids),
    deco(770,(p,t)=>camel(p,t)),
    deco(855,(p,t)=>jungleTree(p,t,70,2)),
    deco(905,(p,t)=>jungleTree(p,t,58,4)),
    wonder(965,'amazon','The Amazon',['The biggest rainforest on Earth.','About one in ten of all known kinds of animals and plants live in it.'],kapok),
    person(1015,'explorer',[['Shh. Something in the ferns is wagging.','Could be a jaguar. Could be a dog.'],['I’ve found 40 new kinds of beetle.','None of them like me.']]),
    hiddenDog(1062,'mango',fernCover,-1),
    deco(1110,(p,t)=>{jungleTree(p,t,64,5);p.save();p.translate(-6,-46);parrot(p,t);p.restore();}),
    wonder(1188,'falls','Angel Falls',['The highest waterfall in the world.','The water drops 979 m, so far that some turns to mist on the way.'],waterfall),
    deco(1250,(p,t)=>jungleTree(p,t,60,7)),
    deco(1305,p=>umbrella(p)),
    person(1345,'kai',[['Gnarly ship, dude.','The reef’s right there. Look, don’t touch. It’s alive.'],['Most of Earth is ocean.','Like, about seventy percent, dude.']]),
    wonder(1450,'reef','The Great Barrier Reef',['The biggest coral reef system on Earth, over 2,300 km long.','Tiny animals built it, over thousands of years.'],reef,h(1450)),
    deco(1580,(p,t)=>lighthouse(p,t)),
    deco(1660,p=>pine(p,52,true)),
    person(1702,'pemba',[['The top’s just up there. Pace yourself.','Up high the air gets thin. Good thing you have a helmet.'],['Something fluffy keeps stealing my snacks.','Somewhere past the tents.']]),
    deco(1745,p=>pine(p,44,true)),
    wonder(1800,'everest','Mount Everest',['The highest mountain above sea level: 8,849 m.','It still grows a few millimetres every year.'],summit,h(1800)),
    deco(1868,p=>pine(p,48,true)),
    deco(1902,p=>tent(p)),
    hiddenDog(1945,'blizzard',driftCover,-1),
    wonder(2152,'wall','The Great Wall',['Walls built and rebuilt over about 2,000 years.','Add every part together and it’s over 21,000 km long.'],(p,t)=>{line(p,[[22,0],[22,-26]],1.4,'#5a4430');oval(p,22,-28,5,6,'#ff4a3a');oval(p,22,-28,2.4,3,'#ffd35c');},WALL_TOP),
    deco(2290,(p,t)=>sequoia(p,t,190)),
    person(2340,'june',[['Some of these trees were already old when Rome was young.','Please don’t climb them. I’m very tired.'],['Fire helps these trees.','Their cones open in the heat. Clever, huh?']]),
    wonder(2392,'sequoia','The giant sequoias',['The biggest trees on Earth.','Some are more than 3,000 years old.'],(p,t)=>sequoia(p,t,230)),
    deco(2460,(p,t)=>sequoia(p,t,170))
  ];
}
// Earth needs a rock from the Moon for Ollie.
const moonRock={x:1125,label:'Grab',when:()=>questStage('moonrock')===1&&!hasItem('moonrock'),
  draw(p,t){boulder(p,14,10,'#cfcbe0','#6c678e');sparkle(p,0,-20,t);},
  async act(){giveItem('moonrock');advanceQuest('moonrock');sound('shield');await talk('A Moon rock',['Grey, dusty and about 4 billion years old.','Ollie is going to love it.']);}};

const otherWorlds=buildThings;
buildThings=function(key){
  if(key==='earth')return earthThings({x:0,label:'Take off',act:async()=>takeOff(),ship:true});
  const list=otherWorlds(key);if(key==='moon')list.push(moonRock);return list;
};
const otherSkies=surfaceSky;
surfaceSky=function(time,turn){if(walk.key==='earth')earthSky(time,turn);else otherSkies(time,turn);};
