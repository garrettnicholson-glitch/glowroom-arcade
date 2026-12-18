import {clamp} from './core.mjs';
export const wrap=(value,min,max)=>min+((value-min)%(max-min)+(max-min))%(max-min);
export function cloudPosition(i,seconds){const speed=.65+(i%4)*.12;return {x:wrap(-72+i*17.7+seconds*speed,-86,86),y:15+(i%3)*3.6,z:-27+(i*13.3)%68+Math.sin(seconds*.025+i)*1.8}}
export function daylight(time){return clamp(time<340?1:time<390?1-(time-340)/50:time<450?0:(time-450)/30,0,1)}
export function createAtmosphere(T,{scene,height,random,reduced}){
  const group=new T.Group();group.name='Living valley atmosphere';scene.add(group);
  function glowTexture(){const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.2,'rgba(255,255,255,.65)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
  const glow=glowTexture(),clouds=[],shadows=[];
  const cloudGeometry=new T.IcosahedronGeometry(1,2),shadeGeometry=new T.PlaneGeometry(19,11);shadeGeometry.rotateX(-Math.PI/2);
  for(let i=0;i<10;i++){
    const cloud=new T.Group(),material=new T.MeshStandardMaterial({color:'#f7f1de',transparent:true,opacity:.58,roughness:1,depthWrite:false});group.add(cloud);
    for(let j=0;j<5;j++){let puff=new T.Mesh(cloudGeometry,material);puff.position.set((j-2)*2.1,Math.sin(j*2.2)*.5,Math.cos(j)*.6);puff.scale.set(2.9,1.1+j%2*.5,1.9);cloud.add(puff)}clouds.push(cloud);
    const shadow=new T.Mesh(shadeGeometry,new T.MeshBasicMaterial({color:'#365b46',map:glow,transparent:true,opacity:.085,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));group.add(shadow);shadows.push(shadow);
  }
  // All the small life uses pooled geometry and shared materials.
  const fireflyCount=56,fireflyBase=Array.from({length:fireflyCount},(_,i)=>({x:-31+random()*63,z:i<36?-24+random()*12:8+random()*13,phase:random()*6.28}));
  const flyPositions=new Float32Array(fireflyCount*3),fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(flyPositions,3));const fireflies=new T.Points(fg,new T.PointsMaterial({color:'#f0e7a1',map:glow,size:.34,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));group.add(fireflies);
  const butterflies=[],wingGeometry=new T.CircleGeometry(.18,5);for(let i=0;i<10;i++){const b=new T.Group(),m=new T.MeshBasicMaterial({color:['#ead8a2','#dcc4db','#efc79d'][i%3],side:T.DoubleSide,transparent:true,opacity:.8});for(let side of [-1,1]){const wing=new T.Mesh(wingGeometry,m);wing.position.x=side*.12;b.add(wing)}b.userData={x:-28+random()*51,z:-11+random()*25,phase:i*1.7};group.add(b);butterflies.push(b)}
  const rippleGeometry=new T.BufferGeometry(),rippleVertices=[];for(let i=0;i<12;i++){let x=-34+i*6.2;for(let j=0;j<5;j++)rippleVertices.push(x+j*.36,.035,-18.3+(i%3-1)*.8,x+j*.36+.24,.035,-18.3+(i%3-1)*.8)}rippleGeometry.setAttribute('position',new T.Float32BufferAttribute(rippleVertices,3));const ripples=new T.LineSegments(rippleGeometry,new T.LineBasicMaterial({color:'#cde4cd',transparent:true,opacity:.3,depthWrite:false}));group.add(ripples);
  const birds=[];for(let i=0;i<4;i++){let geometry=new T.BufferGeometry().setFromPoints([new T.Vector3(-.45,0,0),new T.Vector3(0,-.12,0),new T.Vector3(.45,0,0)]),bird=new T.Line(geometry,new T.LineBasicMaterial({color:'#5a7060',transparent:true,opacity:.65}));bird.userData={index:i};group.add(bird);birds.push(bird)}
  let windTime=0;const dryCloud=new T.Color('#f7f1de'),wetCloud=new T.Color('#84988b'),cloudColor=new T.Color();
  return {update(dt,{time,light,wet,paused}){
    if(!paused&&!reduced)windTime+=dt*(1+wet*.7);let t=windTime;
    for(let i=0;i<clouds.length;i++){const p=cloudPosition(i,t),cloud=clouds[i];cloud.position.set(p.x,p.y,p.z);cloud.rotation.y=Math.sin(t*.025+i)*.08;cloud.children[0].material.color.copy(cloudColor.copy(dryCloud).lerp(wetCloud,wet*.7));cloud.children[0].material.opacity=(.48+wet*.12)*(.65+light*.35);shadows[i].position.set(p.x-3,height(p.x-3,p.z)+.12,p.z);shadows[i].material.opacity=(.035+light*.055)*(1-wet*.5);}
    fireflies.material.opacity=(1-light)*.85*(1-wet*.7);fireflies.visible=light<.8;for(let i=0;i<fireflyCount;i++){const b=fireflyBase[i],pulse=.7+Math.sin(t*.9+b.phase)*.3;flyPositions[i*3]=b.x+Math.sin(t*.3+b.phase)*1.4;flyPositions[i*3+1]=height(b.x,b.z)+.7+pulse*1.7;flyPositions[i*3+2]=b.z+Math.cos(t*.24+b.phase)*1.3}fg.attributes.position.needsUpdate=true;
    for(let b of butterflies){let p=b.userData,x=p.x+Math.sin(t*.35+p.phase)*1.6,z=p.z+Math.cos(t*.25+p.phase)*1.2;b.visible=light>.45&&wet<.35;b.position.set(x,height(x,z)+.8+Math.sin(t*.8+p.phase)*.25,z);b.rotation.y=t*.2+p.phase;b.children[0].rotation.y=Math.sin(t*13+p.phase)*.7;b.children[1].rotation.y=-Math.sin(t*13+p.phase)*.7;}
    ripples.position.x=reduced?0:Math.sin(t*.25)*1.2;ripples.material.opacity=.15+light*.22;
    for(let b of birds){let i=b.userData.index;b.visible=light>.5&&wet<.5;b.position.set(wrap(-60+t*2.3+i*2.2,-72,72),14+i*.5,-7+Math.sin(t*.06)*8+i*.9);b.rotation.z=Math.sin(t*3+i)*.12;}
  }};
}
