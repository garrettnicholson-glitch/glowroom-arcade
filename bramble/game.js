import * as T from './vendor/three.module.js';
import {enrich} from './nature.js';
import {createDrake} from './drake.js';
import {WoodlandAudio} from './audio.js';
import {createFlames,inFlameCone} from './flames.js';
const woodlandAudio=new WoodlandAudio();
const $=id=>document.getElementById(id),canvas=$('world');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.setClearColor(0xb4c7b3);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
const scene=new T.Scene();scene.fog=new T.FogExp2(0xb4c7b3,.018);const camera=new T.PerspectiveCamera(64,innerWidth/innerHeight,.1,180);camera.position.set(0,2.1,12);camera.rotation.order='YXZ';let yaw=0,pitch=-.07;scene.add(new T.HemisphereLight(0xe6efd1,0x667149,2.4));const sun=new T.DirectionalLight(0xffe7ae,3);sun.position.set(-25,45,-30);scene.add(sun);
const mats={};function mat(c){return mats[c]??=new T.MeshStandardMaterial({color:c,roughness:1,flatShading:true})}function mesh(g,c,x=0,y=0,z=0,parent=scene){let m=new T.Mesh(g,mat(c));m.position.set(x,y,z);parent.add(m);return m}function box(x,y,z,c,px,py,pz,parent){return mesh(new T.BoxGeometry(x,y,z),c,px,py,pz,parent)}function ball(x,y,z,c,px,py,pz,parent){let m=mesh(new T.IcosahedronGeometry(1,1),c,px,py,pz,parent);m.scale.set(x,y,z);return m}
mesh(new T.PlaneGeometry(240,240),0x758150).rotation.x=-Math.PI/2;
// A winding footpath and a shallow woodland pond.
for(let i=0;i<42;i++){let z=20-i*2.5;let m=mesh(new T.CircleGeometry(3.2,12),0xa7a17a,Math.sin(z*.07)*3,.015,z);m.rotation.x=-Math.PI/2;}
let pond=mesh(new T.CircleGeometry(12,48),0x789e99,22,.03,-26);pond.rotation.x=-Math.PI/2;pond.scale.set(1,.63,1);
let seed=47;function rand(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
for(let i=0;i<175;i++){let x=(rand()-.5)*155,z=(rand()-.6)*150;if(Math.abs(x-Math.sin(z*.07)*3)<5||Math.hypot(x-22,(z+26)/.63)<13)continue;let h=7+rand()*11;mesh(new T.CylinderGeometry(.15,.45,h,5),0x655947,x,h/2,z);for(let j=0;j<3;j++){let m=mesh(new T.ConeGeometry(2.5+rand()*2,5.5,6),[0x526c4d,0x65794e,0x7b8654,0x8c8d56][i%4],x,h-2+j*1.8,z);m.rotation.y=rand()*6;}if(i%3===0)ball(1.4,.6,1,0x7d8269,x+2,.5,z+2);}
const patches=[];for(let i=0;i<28;i++){const z=7-i*3.7;patches.push({x:Math.sin(z*.07)*3+(i%2?3:-3),z,r:3,ready:0});}
const bladeGeo=new T.ConeGeometry(.15,1.7,3);const grass=new T.InstancedMesh(bladeGeo,mat(0x9aab61),4200);const dummy=new T.Object3D();for(let i=0;i<4200;i++){let p=patches[i%patches.length],a=rand()*Math.PI*2,r=Math.sqrt(rand())*p.r;dummy.position.set(p.x+Math.cos(a)*r,.45,p.z+Math.sin(a)*r);dummy.rotation.set((rand()-.5)*.4,rand()*6,(rand()-.5)*.3);dummy.scale.set(.7+rand(),.5+rand()*.7,.7+rand());dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);grass.setColorAt(i,new T.Color([0xa8b66b,0x929b51,0xb6b874,0x788a4e][i%4]));}scene.add(grass);
const {dog,legs,tail}=createDrake(scene);let dogTarget=null,pointTime=0,dogCooldown=0;
const muzzleLight=new T.PointLight(0xffbc65,0,9);camera.add(muzzleLight);muzzleLight.position.set(.34,-.2,-1.5);
const nature=enrich(scene,renderer,dog,grass,sun);
// Visible first-person shotgun and hunter's hands.
const gun=new T.Group();camera.add(gun);scene.add(camera);gun.position.set(.34,-.43,-.65);gun.rotation.x=.04;box(.11,.13,.55,0x705039,0,-.02,.06,gun);box(.08,.09,.95,0x323d3a,0,.04,-.55,gun);box(.012,.018,.8,0x68746b,0,.095,-.55,gun);ball(.085,.09,.15,0x9a6748,.07,-.09,-.1,gun);box(.18,.17,.35,0x67704b,.1,-.18,.08,gun);
const cannon=new T.Group();
gun.add(cannon);
const shotgun=new T.Group();
for(const part of [...gun.children])if(part!==cannon)shotgun.add(part);
gun.add(shotgun);
cannon.visible=false;
box(.34,.28,.62,0x384c43,0,0,-.09,cannon);
box(.38,.08,.38,0xb0824f,0,.16,-.15,cannon);
box(.32,.29,.46,0x6c5c45,.19,-.16,-.04,cannon);
const rotor=new T.Group();
rotor.position.set(0,.06,-.45);
cannon.add(rotor);
for(let i=0;i<6;i++){
 const angle=i*Math.PI/3;
 const x=Math.cos(angle)*.09,y=Math.sin(angle)*.09;
 const barrel=mesh(new T.CylinderGeometry(.028,.028,.91,8),0x536661,x,y,-.38,rotor);
 barrel.rotation.x=Math.PI/2;
}
for(const z of [0,-.70]){
 const collar=mesh(new T.CylinderGeometry(.15,.15,.09,12),0x293832,0,0,z,rotor);
 collar.rotation.x=Math.PI/2;
}
const cannonFlash=new T.Mesh(new T.OctahedronGeometry(.17),new T.MeshBasicMaterial({color:0xffcf70}));
cannonFlash.position.set(0,.06,-1.36);
cannonFlash.scale.z=2;
cannonFlash.visible=false;
cannon.add(cannonFlash);

const flamethrower=new T.Group();
gun.add(flamethrower);
flamethrower.visible=false;
box(.22,.19,.56,0x35423c,0,0,-.28,flamethrower);
box(.15,.19,.3,0x654d35,.04,-.12,.05,flamethrower);
for(const x of [-.14,.14]){
 const tank=mesh(new T.CylinderGeometry(.085,.085,.46,12),0xb26732,x,-.07,-.15,flamethrower);
 tank.rotation.x=Math.PI/2;
}
const nozzle=mesh(new T.CylinderGeometry(.055,.08,.64,12),0x647469,0,.04,-.67,flamethrower);
nozzle.rotation.x=Math.PI/2;
const flameMuzzle=new T.Object3D();
flameMuzzle.position.set(0,.04,-1.02);
flamethrower.add(flameMuzzle);
const flames=createFlames(scene);
const flameOrigin=new T.Vector3(), flameAim=new T.Vector3(), flameOffset=new T.Vector3();

const loadouts=[
 {name:'12 Gauge',capacity:2,reloadTime:1.3},
 {name:'Giant Machine Gun',capacity:60,reloadTime:2},
 {name:'Flamethrower',capacity:40,reloadTime:2.2,delay:.09}
];
let weapon=0,reserve=loadouts.map(loadout=>loadout.capacity),shotDelay=0,triggerKey=false;
const triggerPointers=new Set();
const equipped=()=>loadouts[weapon];
function switchWeapon(){
 if(!running||paused||reloading)return;
 reserve[weapon]=ammo;
 weapon=(weapon+1)%loadouts.length;
 ammo=reserve[weapon];
 shotDelay=0;
 clearTrigger();
 updateWeapon();
 canvas.focus();
 toast(equipped().name+' equipped');
}
function updateWeapon(){
 shotgun.visible=weapon===0;
 cannon.visible=weapon===1;
 $('loadout').textContent=equipped().name;
 flamethrower.visible=weapon===2;
 const nextWeapon=loadouts[(weapon+1)%loadouts.length];
 $('swapweapon').textContent='Equip '+(nextWeapon.name==='12 Gauge'?'shotgun':nextWeapon.name.toLowerCase());
 document.body.classList.toggle('hold-to-fire',weapon!==0);
 $('reload').querySelector('span').textContent=weapon===2?'REFUEL':'RELOAD';
 $('reload').setAttribute('aria-label',weapon===2?'Refuel flamethrower':'Reload weapon');
 updateHUD();
}
function clearTrigger(){
 triggerKey=false;
 triggerPointers.clear();
}
function pressTrigger(e){
 triggerPointers.add(e.pointerId);
 fire();
}
function releaseTrigger(e){triggerPointers.delete(e.pointerId);}

let running=false,paused=false,time=120,score=0,bagged=0,shots=0,successfulShots=0,ammo=2,reloading=0,elapsed=0,recoil=0,birds=[],last=performance.now(),sound=true,audio;const keys={},move={x:0,y:0};let toastTime=0;
function toast(s){$('toast').textContent=s;$('toast').style.opacity=1;toastTime=3;}
function tone(f,d=.15,type='sine',vol=.1){if(!sound)return;audio??=new(window.AudioContext||window.webkitAudioContext)();let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(40,f/3),audio.currentTime+d);g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+d);}
const species=[{name:'Grouse',points:100,size:1.65,color:0x8a6847,wing:0xa98b62,speed:4.2},{name:'Pheasant',points:150,size:2,color:0x965b31,wing:0xac8051,speed:4.8},{name:'Turkey vulture',points:250,size:2.8,color:0x342f2c,wing:0x5e5950,speed:3.2}];
function flush(p){p.ready=elapsed+14;let count=2+Math.floor(Math.random()*2);for(let i=0;i<count;i++){
 const kind=species[Math.floor(Math.random()*species.length)],g=new T.Group();
 ball(.2,.18,.4,kind.color,0,0,0,g);ball(.14,.15,.18,kind.name==='Turkey vulture'?0x9b4239:0x66553a,0,.14,-.35,g);
 let beak=mesh(new T.ConeGeometry(.065,.19,8),0xc7af71,0,.11,-.55,g);beak.rotation.x=-Math.PI/2;
 const wings=[];for(let side of [-1,1]){let w=new T.Group();w.position.x=side*.15;g.add(w);let flight=ball(.5,.045,.25,kind.wing,side*.36,0,0,w);flight.rotation.y=side*.18;for(let j=0;j<5;j++){let f=ball(.27,.025,.055,kind.wing,side*(.52+j*.035),0,.04+j*.055,w);f.rotation.y=side*-.3;}wings.push(w);}
 const tail=ball(.15,.04,kind.name==='Pheasant'?.63:.23,kind.wing,0,-.02,kind.name==='Pheasant'?.62:.42,g);
 g.scale.setScalar(kind.size);g.position.set(p.x+i*1.2,.9,p.z);scene.add(g);birds.push({g,wings,kind,age:0,v:new T.Vector3((Math.random()-.5)*4,2.4+Math.random(),-kind.speed),hit:false});}
 toast('Drake flushed birds! Grouse 100 · Pheasant 150 · Vulture 250');woodlandAudio.flush();}
function updateHUD(){$('score').textContent=score;$('shells').textContent=reloading?(weapon===2?'REFUELING':'RELOADING'):(weapon?`${ammo} / ${equipped().capacity}`:('▮ '.repeat(ammo)+'▯ '.repeat(2-ammo)));{const ts=Math.ceil(time);$('timer').textContent=`${Math.floor(ts/60).toString().padStart(2,'0')}:${(ts%60).toString().padStart(2,'0')}`}}
function reload(){if(!running||paused||ammo===equipped().capacity||reloading)return;reloading=equipped().reloadTime;toast(weapon===2?'Refueling…':'Reloading…');woodlandAudio.reload();updateHUD();}
function markHit(){
 successfulShots++;
 $('hit').style.opacity=1;
 setTimeout(()=>$('hit').style.opacity=0,250);
}
function bagBird(bird){
 bird.v.set(0,-5,0);
 score+=bird.kind.points;
 bagged++;
 toast(`${bird.kind.name} +${bird.kind.points} points — good work, Drake!`);
}
function fireFlames(){
 flameMuzzle.getWorldPosition(flameOrigin);
 camera.getWorldDirection(flameAim);
 flames.burst(flameOrigin,flameAim);
 let ignited=false;
 for(const bird of birds){
  if(bird.hit)continue;
  flameOffset.subVectors(bird.g.position,camera.position);
  if(!inFlameCone(flameOffset,flameAim,bird.kind.size*.28))continue;
  bird.hit=true;
  bird.burnTime=.85;
  bird.emberDelay=0;
  bird.v.multiplyScalar(.65);
  flames.trail(bird.g.position,bird.kind.size);
  ignited=true;
 }
 if(ignited){markHit();toast('Birds caught fire!');}
}
function fire(){
 if(!running||paused||reloading||shotDelay>0)return;
 if(!ammo){reload();return;}
 ammo--;
 shots++;
 camera.rotation.set(pitch,yaw,0);
 camera.updateMatrixWorld();
 if(weapon===2){
  shotDelay=equipped().delay;
  recoil=.02;
  muzzleLight.intensity=8;
  woodlandAudio.noiseHit(.14,.19,680);
  fireFlames();
 }else{
  shotDelay=weapon?.12:0;
  recoil=weapon?.065:.13;
  muzzleLight.intensity=12;
  woodlandAudio.shot();
  if(!weapon)navigator.vibrate?.(25);
  let target=null,best=.15;
  for(const bird of birds){
   if(bird.hit)continue;
   const p=bird.g.position.clone().project(camera);
   const dist=Math.hypot(p.x,p.y/camera.aspect);
   if(p.z<1&&p.z>0&&dist<best){best=dist;target=bird;}
  }
  if(target){target.hit=true;bagBird(target);markHit();}
  else if(!weapon||!ammo)toast(ammo?'A little ahead of the bird…':'Empty — tap reload');
 }
 updateHUD();
}
function updateBirds(dt){
 for(const b of birds){
  b.age+=dt;
  b.g.position.addScaledVector(b.v,dt);
  if(b.v.x||b.v.z)b.g.rotation.y=Math.atan2(-b.v.x,-b.v.z);
  b.wings.forEach((w,i)=>w.rotation.z=Math.sin(elapsed*(b.burnTime>0?31:20))*(i?1:-1)*.7);
  if(!b.hit)b.v.y=Math.max(.3,b.v.y-dt*.13);
  if(b.burnTime>0){
   b.burnTime-=dt;
   if(b.burnTime<=0||b.g.position.y<0){b.burnTime=0;bagBird(b);}
  }
  if(b.emberDelay!==undefined){
   b.g.rotation.z=Math.sin(elapsed*16)*.35;
   b.emberDelay-=dt;
   if(b.emberDelay<=0){flames.trail(b.g.position,b.kind.size);b.emberDelay+=.045;}
  }
  if(b.g.position.y<0||(b.age>12&&b.emberDelay===undefined)){
   scene.remove(b.g);
   b.remove=true;
  }
 }
 birds=birds.filter(b=>!b.remove);
}
function start(){woodlandAudio.unlock();running=true;paused=false;time=120;score=bagged=shots=successfulShots=0;flames.clear();reserve=loadouts.map(loadout=>loadout.capacity);ammo=equipped().capacity;shotDelay=0;reloading=0;updateWeapon();camera.position.set(0,2.1,12);yaw=0;pitch=-.07;for(let b of birds)scene.remove(b.g);birds=[];patches.forEach(p=>p.ready=0);dogTarget=null;pointTime=0;dogCooldown=0;dog.position.set(2,0,8);$('intro').hidden=true;$('results').hidden=true;document.body.classList.add('playing');clearMovement();canvas.focus();$('pause').textContent='Ⅱ';$('pause').setAttribute('aria-label','Pause game');toast('Follow Drake — he’ll search ahead and flush birds');updateHUD();}
function clearMovement(){
 clearTrigger();
 for(const key of Object.keys(keys))delete keys[key];
 move.x=move.y=0;
 $('knob').style.transform='';
}
function releaseMouse(){
 if(document.pointerLockElement===canvas)document.exitPointerLock();
}
function setPaused(value){
 paused=value;
 clearMovement();
 look=null;
 if(paused)releaseMouse();
 $('pause').textContent=paused?'▶':'Ⅱ';
 $('pause').setAttribute('aria-label',paused?'Resume game':'Pause game');
 toast(paused?'Hunt paused':'Back on the trail');
}
$('start').onclick=start;
$('again').onclick=start;
$('reload').onclick=reload;
$('swapweapon').onclick=switchWeapon;
const fireButton=$('fire');
fireButton.onpointerdown=e=>{
 if(!weapon||e.button!==0||!running||paused)return;
 e.preventDefault();
 fireButton.setPointerCapture(e.pointerId);
 pressTrigger(e);
};
fireButton.onclick=e=>{if(!weapon||e.detail===0)fire();};
fireButton.addEventListener('lostpointercapture',releaseTrigger);
window.addEventListener('pointerup',releaseTrigger);
window.addEventListener('pointercancel',releaseTrigger);
$('sound').onclick=()=>{sound=!sound;woodlandAudio.enabled=sound;woodlandAudio.unlock();$('sound').style.color=sound?'#e9b477':'';$('sound').setAttribute('aria-label',sound?'Mute sound':'Enable sound')};
$('pause').onclick=()=>{if(running)setPaused(!paused);};

const movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
window.addEventListener('keydown',e=>{
 if(!running||!$('leaderboard').hidden||e.ctrlKey||e.altKey||e.metaKey||
    e.target.closest?.('input,textarea,select,[contenteditable]'))return;
 if(e.code==='Escape'&&!e.repeat){setPaused(!paused);return;}
 if(paused)return;
 if(movementKeys.has(e.code)){
  e.preventDefault();
  keys[e.code]=true;
 }else if(e.code==='KeyQ'&&!e.repeat){
  switchWeapon();
 }else if(e.code==='KeyR'&&!e.repeat){
  reload();
 }else if(e.code==='Space'&&!e.target.closest?.('button,a')){
  e.preventDefault();
  if(!e.repeat){triggerKey=weapon!==0;fire();}
 }
});
window.addEventListener('keyup',e=>{delete keys[e.code];if(e.code==='Space')triggerKey=false;});
window.addEventListener('blur',()=>{if(running&&!paused)setPaused(true);});

const mouseAim=$('mouseaim');
mouseAim.onclick=async()=>{
 if(!running||paused)return;
 try{
  if(!canvas.requestPointerLock)throw new Error('Pointer lock unavailable');
  await canvas.requestPointerLock();
 }catch{
  toast('Hold left mouse and drag to aim.');
 }
};
document.addEventListener('pointerlockerror',()=>toast('Hold left mouse and drag to aim.'));
let mouseLocked=false;
document.addEventListener('pointerlockchange',()=>{
 const locked=document.pointerLockElement===canvas;
 if(locked&&(!running||paused)){releaseMouse();return;}
 if(locked){
  look=null;
  canvas.focus();
 }
 const exited=mouseLocked&&!locked;
 mouseLocked=locked;
 document.body.classList.toggle('mouse-locked',locked);
 if(exited&&running&&!paused)setPaused(true);
});

let look=null;
function aim(dx,dy){
 yaw-=dx*.004;
 pitch=T.MathUtils.clamp(pitch-dy*.003,-1.25,.65);
}
canvas.addEventListener('pointerdown',e=>{
 if(!running||paused||e.button!==0)return;
 e.preventDefault();
 canvas.focus();
 woodlandAudio.unlock();
 if(mouseLocked){if(weapon)pressTrigger(e);else fire();return;}
 // Keep the aiming pointer stable while a second touch fires.
 if(e.pointerType==='touch'&&look&&look.id!==e.pointerId){if(weapon){canvas.setPointerCapture(e.pointerId);pressTrigger(e);}else fire();return;}
 if(look)return;
 look={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
 canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('mousemove',e=>{
 if(mouseLocked&&running&&!paused)aim(e.movementX,e.movementY);
});
canvas.addEventListener('pointermove',e=>{
 if(mouseLocked||look?.id!==e.pointerId||paused)return;
 const dx=e.clientX-look.x,dy=e.clientY-look.y;
 look.travel+=Math.hypot(dx,dy);
 aim(dx,dy);
 look.x=e.clientX;
 look.y=e.clientY;
});
function endLook(e){
 releaseTrigger(e);
 if(look?.id!==e.pointerId)return;
 if(e.type==='pointerup'&&look.travel<=3&&e.pointerType==='mouse')fire();
 look=null;
}
canvas.addEventListener('pointerup',endLook);
canvas.addEventListener('pointercancel',endLook);
canvas.addEventListener('lostpointercapture',endLook);
let joyId=null;const joy=$('joystick');function joyMove(e){const r=joy.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;let l=Math.max(34,Math.hypot(x,y));move.x=x/l;move.y=-y/l;$('knob').style.transform=`translate(${move.x*30}px,${-move.y*30}px)`;}joy.onpointerdown=e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)};joy.onpointermove=e=>{if(e.pointerId===joyId)joyMove(e)};joy.onpointerup=joy.onpointercancel=()=>{joyId=null;move.x=move.y=0;$('knob').style.transform='';};
// Drake quarters ahead, picks a nearby grass patch, points, then flushes it.
function updateDrake(dt){
 dogCooldown=Math.max(0,dogCooldown-dt);
 const forward=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const player=camera.position.clone();player.y=0;
 const flockUp=birds.some(b=>!b.hit&&b.age<7);
 if(dogTarget&&(dogTarget.ready>elapsed||Math.hypot(dogTarget.x-player.x,dogTarget.z-player.z)>19)){dogTarget=null;pointTime=0;}
 if(!dogTarget&&!flockUp&&!dogCooldown){
  let best=Infinity;
  for(const p of patches){
   const dx=p.x-player.x,dz=p.z-player.z,dist=Math.hypot(dx,dz),front=dx*forward.x+dz*forward.z;
   if(p.ready>elapsed||dist>16||front<1.5)continue;
   const rank=dist+Math.abs(dx*forward.z-dz*forward.x)*.4;
   if(rank<best){best=rank;dogTarget=p;pointTime=0;}
  }
 }
 let goal=player.clone().addScaledVector(forward,7);
 goal.x+=Math.cos(yaw)*Math.sin(elapsed*1.4)*2.2;
 goal.z-=Math.sin(yaw)*Math.sin(elapsed*1.4)*2.2;
 if(dogTarget)goal.set(dogTarget.x,0,dogTarget.z);
 const delta=goal.clone().sub(dog.position);delta.y=0;const dist=delta.length();
 let pointing=!!dogTarget&&dist<1.35;
 if(!pointing&&dist>.15){
  const step=Math.min(dist,dt*5.2);dog.position.addScaledVector(delta.normalize(),step);
  // Group.lookAt faces local +Z; this model's muzzle faces -Z.
  const desired=Math.atan2(-delta.x,-delta.z);dog.rotation.y+=Math.atan2(Math.sin(desired-dog.rotation.y),Math.cos(desired-dog.rotation.y))*Math.min(1,dt*9);
 }
 dog.position.y=pointing||dist<.2?0:Math.abs(Math.sin(elapsed*10))*.018;
 legs.forEach((l,i)=>l.rotation.x=pointing?(i===0?-.45:0):(dist>.2?Math.sin(elapsed*10+[0,Math.PI,Math.PI,0][i])*.35:0));
 tail.rotation.y=pointing?0:Math.sin(elapsed*13)*.3;
 let status=flockUp?'BIRDS UP':dogTarget?'TRACKING BIRDS':'SEARCHING AHEAD';
 if(pointing){
  status='ON POINT';pointTime+=dt;
  if(pointTime-dt<=0){toast('Drake is on point — birds in the grass!');woodlandAudio.chirp(450,.15);}
  if(pointTime>=1.1){flush(dogTarget);dogTarget=null;pointTime=0;dogCooldown=6;status='BIRDS UP';}
 }
 $('dogstate').textContent=status;
 $('dogstatus').textContent=status==='ON POINT'?'BIRDS FOUND — GET READY':status==='BIRDS UP'?'DRAKE FLUSHED A FLOCK — LOOK UP':'GERMAN SHORTHAIRED POINTER · '+status;
}
function frame(now){requestAnimationFrame(frame);let dt=Math.min((now-last)/1000,.05);last=now;elapsed+=dt;if(running&&!paused){time=Math.max(0,time-dt);if(!time){running=false;clearMovement();flames.clear();releaseMouse();document.body.classList.remove('playing');if(!window.GlowScores)saveScore();(window.GlowScores?GlowScores.submit({game:'bramble',score,label:'Bramble'}):Promise.resolve()).then(()=>{if(!running)$('results').hidden=false});$('resulttext').textContent=`${score} points · ${bagged} birds · ${shots} shots · ${shots?Math.round(successfulShots/shots*100):0}% accuracy.`;}let mx=move.x+((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0),mz=move.y+((keys.KeyW||keys.ArrowUp)?1:0)-((keys.KeyS||keys.ArrowDown)?1:0),len=Math.max(1,Math.hypot(mx,mz));camera.position.x+=(mx*Math.cos(yaw)-mz*Math.sin(yaw))*dt*4/len;camera.position.z+=(-mx*Math.sin(yaw)-mz*Math.cos(yaw))*dt*4/len;camera.position.x=T.MathUtils.clamp(camera.position.x,-60,60);camera.position.z=T.MathUtils.clamp(camera.position.z,-105,25);camera.position.y=2.1+Math.sin(elapsed*9)*.035*Math.min(1,Math.abs(mx)+Math.abs(mz));for(let p of patches)if(elapsed>p.ready&&Math.hypot(camera.position.x-p.x,camera.position.z-p.z)<p.r)flush(p);if(running&&reloading){reloading-=dt;if(reloading<=0){reloading=0;ammo=equipped().capacity;tone(240);toast(weapon===2?'Flamethrower refueled':weapon?'Machine gun reloaded':'Two shells. Make them count.');}}shotDelay=Math.max(0,shotDelay-dt);if(weapon&&(triggerKey||triggerPointers.size))fire();if(running){updateDrake(dt);updateBirds(dt);flames.update(dt);}updateHUD();}else if(!running&&$('results').hidden){dog.position.y=Math.sin(elapsed*2)*.015;}camera.rotation.set(pitch,yaw,0);recoil=Math.max(0,recoil-dt*.65);muzzleLight.intensity=Math.max(0,muzzleLight.intensity-dt*180);cannonFlash.visible=weapon===1&&muzzleLight.intensity>6;if(cannonFlash.visible){rotor.rotation.z+=dt*22;cannonFlash.rotation.z+=dt*15;}gun.position.z=-.65+recoil;gun.rotation.x=.04+recoil*1.4+(reloading?-.65:0);gun.position.y=-.43+Math.sin(elapsed*2)*.006;grass.rotation.z=Math.sin(elapsed*.9)*.001;if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').style.opacity=0;}woodlandAudio.update(dt,Math.abs(move.x)+Math.abs(move.y)> .1||!!(Object.keys(keys).length),running&&!paused);nature.update(dt,elapsed,camera);renderer.render(scene,camera);}requestAnimationFrame(frame);window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

let leaderboard=[];try{const saved=JSON.parse(localStorage.getItem('bramble-scores-v1')||'[]');if(Array.isArray(saved))leaderboard=saved.filter(x=>Number.isFinite(x.points)&&typeof x.name==='string').slice(0,8);}catch{}
function drawLeaderboard(){const list=$('scores');list.replaceChildren();if(!leaderboard.length){let li=document.createElement('li');li.textContent='Your first hunt starts the board.';list.append(li);}leaderboard.forEach((entry,i)=>{let li=document.createElement('li'),name=document.createElement('span'),points=document.createElement('strong');name.textContent=`${i+1}. ${entry.name}`;points.textContent=`${entry.points} pts`;li.append(name,points);list.append(li);});}
function saveScore(){const name=$('huntername').value.trim().slice(0,18)||'Hunter';leaderboard.push({name,points:score,birds:bagged});leaderboard.sort((a,b)=>b.points-a.points);leaderboard=leaderboard.slice(0,8);try{localStorage.setItem('bramble-scores-v1',JSON.stringify(leaderboard));}catch{}drawLeaderboard();}
$('night').onclick=()=>{const night=nature.toggle();$('night').textContent=night?'☀':'☾';$('night').setAttribute('aria-label',night?'Switch to day':'Switch to night');$('timeLabel').textContent=night?'AURORA NIGHT':'EARLY AUTUMN';toast(night?'Moonrise — look up for the northern lights':'Golden morning at Willow Creek');};
$('board').onclick=()=>{if(running&&!paused)setPaused(true);if(window.GlowScores){GlowScores.board({game:'bramble',label:'Bramble'});return}$('leaderboard').hidden=false;};
if(window.GlowScores){const nf=document.querySelector('.namefield');if(nf){nf.hidden=true;nf.style.display='none'}}
$('closeboard').onclick=()=>{$('leaderboard').hidden=true;};
$('menu').onclick=()=>{const open=$('mobilemenu').hidden;$('mobilemenu').hidden=!open;$('menu').setAttribute('aria-expanded',String(open));};
joy.addEventListener('lostpointercapture',()=>{joyId=null;move.x=move.y=0;$('knob').style.transform='';});drawLeaderboard();
