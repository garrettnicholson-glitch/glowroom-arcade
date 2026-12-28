/* Solar Drift: swimming, and carrying your puppies.
   Walk into deep water (or methane) and you swim: you float with your head out, paddle left and right,
   and Jump leaps out. Lava just bounces you out. Tap a puppy to pick it up; it wags and bounces in your arms.
   Sometimes it wiggles to get down: tap it and it hops out and follows you again. */
'use strict';

/* ---------------- where the water is ---------------- */
function poolEdge(w,pool){
  if(!pool.edge){const [c,,depth]=pool,top=-depth*.2;let a=c,b=c;while(w.height(a-2)<top&&c-a<600)a-=2;while(w.height(b+2)<top&&b-c<600)b+=2;pool.edge=[a,b];}
  return pool.edge;
}
function waterAt(x){
  const w=walk.world,inside=(a,b)=>arc(x,a)>=0&&arc(x,b)<=0;
  if(walk.key==='earth'){
    if(!seaEdge){const h=w.height;let a=1450,b=1450;while(h(a-2)<SEA_LINE)a-=2;while(h(b+2)<SEA_LINE)b+=2;seaEdge=[a,b];}
    if(inside(...seaEdge))return {top:SEA_LINE,kind:'water'};
  }
  for(const pool of w.pools||[]){const [a,b]=poolEdge(w,pool);if(inside(a,b))return {top:-pool[2]*.2,kind:pool[4]||(String(pool[3]).includes('255,90,30')?'lava':'water')};}
  return null;
}

/* ---------------- swimming ---------------- */
function swimStep(dt,held,still){
  const w=walk.world,sea=waterAt(walk.x);
  if(!sea){walk.swim=false;return false;}
  if(sea.kind==='lava'){
    if(walk.y<sea.top-3&&!walk.boost){walk.vy=w.jump*1.3;walk.grounded=false;walk.boost=true;floatText('Hot hot hot!',50);sound('hit');}
    walk.swim=false;return false;
  }
  if(w.height(walk.x)>sea.top-10){walk.swim=false;return false;}   // shallow edge: just walk
  if(!walk.swim&&walk.y>sea.top-6)return false;                   // still above the water
  if(!walk.swim){walk.swim=true;walk.splash={x:walk.x,born:walk.t};sound('jump');walk.vy*=.3;}
  walk.grounded=false;walk.boost=false;
  walk.vx=Math.max(-RUN_SPEED*.62,Math.min(RUN_SPEED*.62,walk.vx));
  const bob=sea.top-21;
  if(held('jump')&&!still&&walk.y>bob-5&&walk.vy<60){walk.vy=w.jump*.92;sound('jump');walk.splash={x:walk.x,born:walk.t};}
  if(walk.vy>w.jump*.4)walk.vy-=w.gravity*dt;                      // leaping out
  else walk.vy+=((bob-walk.y)*16-walk.vy*4.5)*dt;                  // bobbing at the top
  walk.x=((walk.x+walk.vx*dt)%LAP+LAP)%LAP;
  walk.y+=walk.vy*dt;
  const floor=w.height(walk.x);if(walk.y<floor){walk.y=floor;walk.vy=Math.max(0,walk.vy);}
  if(walk.y>sea.top+1&&walk.vy>0)walk.swim=false;
  return true;
}

/* ---------------- you, maybe holding a puppy ---------------- */
function drawPlayer(p,t){
  const sw=walk.swim;
  if(!sw)oval(p,0,0,10,2.2,'rgba(10,5,30,.25)');
  p.save();
  if(sw){p.translate(0,-14+Math.sin(t*3)*1.5);p.rotate(walk.dir*(Math.abs(walk.vx)>10?.55:.2));p.translate(0,14);}
  drawAstronaut(p,{t,dir:walk.dir,run:sw?Math.min(1,.55+Math.abs(walk.vx)/RUN_SPEED):walk.run,air:walk.grounded||sw?0:1});
  if(walk.carrying)drawCarried(p,t);
  p.restore();
}
function drawCarried(p,t){
  const id=walk.carrying,wants=walk.t>walk.carryWant,since=walk.t-walk.carryT;
  const hop=wants?0:Math.max(0,Math.sin(since*2.4))**10*9;      // a happy little jump now and then
  p.save();p.translate(walk.dir*5,-17-hop);
  if(wants)p.rotate(Math.sin(t*22)*.22);                          // wiggling to get down
  p.scale(.86,.86);
  drawDog(p,id,{t,dir:walk.dir,run:0,air:wants?1:0,wagSpeed:wants?1:2.4});
  p.restore();
  if(wants){const y=-58+Math.sin(t*5)*2;oval(p,walk.dir*6,y,9,8,'rgba(255,255,255,.92)');p.fillStyle='#ff6f91';p.font='bold 10px system-ui';p.textAlign='center';p.fillText('!',walk.dir*6,y+3.5);}
  else if(Math.sin(since*1.3)>.6){for(let i=0;i<2;i++){const k=(t*.8+i*.5)%1;p.fillStyle='rgba(255,111,145,'+(1-k)+')';p.font='9px system-ui';p.fillText('♥',walk.dir*(8+i*6),-44-k*16);}}
}
function pickUp(id){
  if(walk.carrying)putDown();
  walk.carrying=id;walk.carryT=walk.t;walk.carryWant=walk.t+9+Math.random()*10;sound('bark',1);
}
function putDown(){
  const id=walk.carrying;if(!id)return;walk.carrying=null;
  const d=(walk.dogs??={})[id]??={};d.x=((walk.x+walk.dir*16)%LAP+LAP)%LAP;d.y=walk.y+30;d.jump=walk.t;sound('bark',2);
}
// Tap a puppy on the screen to pick it up, or tap the one in your arms to let it down.
function tapDog(cx,cy){
  if(!walk||walk.phase!=='walk'||talking)return false;
  const s=walk.scale||1,r=36*s;
  if(walk.carrying&&walk.youAt&&Math.hypot(cx-walk.youAt[0],cy-walk.youAt[1])<r*1.2){putDown();return true;}
  let best=null,gap=r;
  for(const [id,[x,y]] of Object.entries(walk.dogAt||{})){const g=Math.hypot(cx-x,cy-y);if(g<gap&&packDogs().includes(id)&&id!==walk.carrying){gap=g;best=id;}}
  if(best){pickUp(best);return true;}
  return false;
}

/* ---------------- splashes and bubbles ---------------- */
function swimDraw(place,t){
  const w=walk.world;
  if(walk.splash){const k=(walk.t-walk.splash.born)/.8,sea=waterAt(walk.splash.x);if(k>1||!sea)walk.splash=null;else place(walk.splash.x,sea.top,p=>{p.strokeStyle='rgba(255,255,255,'+(1-k)+')';p.lineWidth=2;p.beginPath();p.ellipse(0,0,8+k*30,2+k*5,0,0,tau);p.stroke();for(let i=0;i<5;i++)oval(p,(i-2)*7,-k*26*Math.sin((i+1)*.9),2,2,'rgba(220,245,255,'+(1-k)+')');});}
  if(walk.swim){const sea=waterAt(walk.x);if(sea){place(walk.x,sea.top,p=>{p.strokeStyle='rgba(255,255,255,.55)';p.lineWidth=1.6;p.beginPath();p.ellipse(0,0,16+Math.sin(t*4)*2,3,0,0,tau);p.stroke();});
    if(!ship.reduced)for(let i=0;i<3;i++){const k=(t*.7+i/3)%1;place(walk.x+Math.sin(i*2+t)*6,walk.y+10+k*14,p=>oval(p,0,0,1.8,1.8,'rgba(230,250,255,'+(.8*(1-k))+')'));}}}
}

/* ---------------- hooks ---------------- */
document.addEventListener('pointerdown',event=>{if(event.target.tagName==='CANVAS'&&mode==='surface'&&event.button===0&&tapDog(event.clientX,event.clientY))event.preventDefault();});
// Earth's sea already draws itself; Earth's new ponds need drawing too.
{const e=WALKS.earth,under=e.under,over=e.over;e.under=function(spot,s,t){under.call(this,spot,s,t);drawPools(this,spot,.9,t);};e.over=function(spot,s,t){drawPools(this,spot,.35,t);over.call(this,spot,s,t);};}
