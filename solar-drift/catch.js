/* Solar Drift: something to do while cruise flies you there. Glimmers stream past the window; tap them to catch them.
   Catches in a row build a streak. Points go into the same capped bonus the pockets of space junk use. */
'use strict';
const GLIMMERS=[{hue:48,pts:2},{hue:186,pts:3},{hue:312,pts:5}];
const flyby={list:[],wait:2,streak:0,best:0,trip:0,told:false,pops:[]};
const flybyOn=()=>mode==='flight'&&cruise&&!near&&!talking&&!dialog.open&&velocity>6&&!!ship.target;
function glimmerAt(g){
  // from the vanishing point out to the edge, faster as it gets close
  const k=(g.t/g.life)**2.1,reach=Math.hypot(width,height)*.56;
  return [width/2+Math.cos(g.a)*reach*k,height*.47+Math.sin(g.a)*reach*k,7+34*k];
}
function flybyFrame(time,dt){
  if(!flybyOn()){
    if(!cruise&&flyby.trip){notify(flyby.trip+' glimmers caught on the way');flyby.trip=0;}
    if(!cruise){flyby.streak=0;flyby.wait=2;}
    flyby.list=[];flyby.pops=[];return;
  }
  flyby.wait-=dt;
  if(flyby.wait<=0&&flyby.list.length<5){
    flyby.wait=.55+Math.random()*.75;const roll=Math.random(),kind=roll<.62?0:roll<.9?1:2;
    // keep off the lower right, where GO sits, and the panels along the top
    const a=[-.35+Math.random()*.7,Math.PI-.55+Math.random()*1.1,Math.PI*.62+Math.random()*.7][Math.floor(Math.random()*3)];
    flyby.list.push({a,t:0,life:3.1-kind*.45,kind});
    if(!flyby.told){flyby.told=true;notify('Tap the glimmers as they fly past');}
  }
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const g of flyby.list){
    g.t+=dt;const [x,y,r]=glimmerAt(g),hue=GLIMMERS[g.kind].hue,fade=clamp(g.t*3,0,1),pulse=1+.12*Math.sin(time*.012+g.a*9);
    ctx.globalAlpha=fade;const q=r*2.1*pulse;ctx.drawImage(glowOf(hue),x-q,y-q,q*2,q*2);
    ctx.fillStyle='hsl('+hue+',100%,88%)';ctx.beginPath();
    for(let k=0;k<8;k++){const w=k*Math.PI/4+time*.0012,d=k%2?r*.2:r*.62*pulse;ctx.lineTo(x+Math.sin(w)*d,y-Math.cos(w)*d);}
    ctx.fill();
  }
  ctx.restore();
  flyby.list=flyby.list.filter(g=>{if(g.got)return false;if(g.t<g.life)return true;flyby.streak=0;return false;});
  ctx.save();ctx.textAlign='center';ctx.font='700 17px system-ui,sans-serif';
  flyby.pops=flyby.pops.filter(p=>time-p.born<900);
  for(const p of flyby.pops){const k=(time-p.born)/900;ctx.globalAlpha=1-k;ctx.fillStyle='hsl('+p.hue+',100%,82%)';ctx.fillText(p.text,p.x,p.y-26*k);}
  ctx.restore();
}
document.addEventListener('pointerdown',event=>{   // on the page, ahead of the canvas, so a catch never steers
  if(event.target.tagName!=='CANVAS'||!flybyOn()||event.button!==0)return;
  const box=canvas.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top;let hit=null,best=1e9;
  for(const g of flyby.list){const [gx,gy,r]=glimmerAt(g),d=Math.hypot(x-gx,y-gy);if(d<Math.max(34,r+16)&&d<best){best=d;hit=g;}}
  if(!hit)return;   // anything else still steers the ship
  event.stopImmediatePropagation();event.preventDefault();
  hit.got=true;flyby.streak++;flyby.trip++;flyby.best=Math.max(flyby.best,flyby.streak);
  const kind=GLIMMERS[hit.kind],given=addBonus(kind.pts*Math.min(3,1+Math.floor(flyby.streak/5)));
  flyby.pops.push({x,y:y-18,hue:kind.hue,born:performance.now(),text:(given?'+'+given:'Caught')+(flyby.streak>1?' · '+flyby.streak+' in a row':'')});
  sound('star',flyby.streak);
},{capture:true});
