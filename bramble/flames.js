import * as T from './vendor/three.module.js';

export const flameRange = 12;
const coneSlope = .24;

export function inFlameCone(offset, direction, radius) {
 const depth = offset.dot(direction);
 const width = .18 + depth * coneSlope + radius;
 return depth > 0 && offset.lengthSq() <= (flameRange + radius) ** 2 &&
  offset.lengthSq() - depth ** 2 <= width ** 2;
}

export function createFlames(scene) {
 const canvas = document.createElement('canvas');
 canvas.width = canvas.height = 64;
 const ctx = canvas.getContext('2d');
 const gradient = ctx.createRadialGradient(32,32,1,32,32,32);
 gradient.addColorStop(0,'#fffbd0');
 gradient.addColorStop(.28,'#ffda50');
 gradient.addColorStop(.57,'#ff791c');
 gradient.addColorStop(.8,'#f7370b88');
 gradient.addColorStop(1,'#d31c0000');
 ctx.fillStyle = gradient;
 ctx.fillRect(0,0,64,64);
 const texture = new T.CanvasTexture(canvas);
 texture.colorSpace = T.SRGBColorSpace;
 const particles = Array.from({length:112},()=>{
  const sprite = new T.Sprite(new T.SpriteMaterial({
   map:texture, blending:T.AdditiveBlending, depthWrite:false, toneMapped:false
  }));
  sprite.visible = false;
  scene.add(sprite);
  return {sprite, velocity:new T.Vector3(), age:0, life:0, size:0};
 });
 let cursor = 0;
 function spark(position, direction, speed, spread, size, life) {
  const particle = particles[cursor++ % particles.length];
  const {sprite,velocity} = particle;
  Object.assign(particle,{age:0,life,size});
  velocity.copy(direction).multiplyScalar(speed);
  velocity.x += (Math.random()-.5)*spread;
  velocity.y += (Math.random()-.5)*spread;
  velocity.z += (Math.random()-.5)*spread;
  sprite.position.copy(position);
  sprite.material.opacity = 1;
  sprite.scale.set(size,size*1.25,1);
  sprite.visible = true;
 }
 const rise = new T.Vector3(0,1,0);
 return {
  burst(muzzle,direction) {
   for(let i=0;i<9;i++)spark(muzzle,direction,19+Math.random()*6,6,.28,.28+Math.random()*.23);
  },
  trail(position,size) {
   spark(position,rise,1.3,2.4,size*.35,.25+Math.random()*.18);
  },
  update(dt) {
   for(const particle of particles) {
    const {sprite,velocity,life,size} = particle;
    if(!sprite.visible)continue;
    particle.age += dt;
    const progress = particle.age/life;
    if(progress>=1){sprite.visible=false;continue;}
    velocity.y += dt*3;
    sprite.position.addScaledVector(velocity,dt);
    sprite.material.opacity = 1-progress;
    const scale = size*(1+progress*3);
    sprite.scale.set(scale,scale*1.25,1);
   }
  },
  clear() {
   for(const {sprite} of particles)sprite.visible=false;
  }
 };
}
