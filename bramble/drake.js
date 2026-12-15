import * as T from './vendor/three.module.js';
export function createDrake(scene){
 const dog=new T.Group();scene.add(dog);
 const brown=new T.MeshStandardMaterial({color:0x71462d,roughness:.85});
 const dark=new T.MeshStandardMaterial({color:0x4c3022,roughness:.86});
 const nose=new T.MeshStandardMaterial({color:0x251a16,roughness:.36});
 const eye=new T.MeshStandardMaterial({color:0x21170d,roughness:.18});
 const collar=new T.MeshStandardMaterial({color:0xc78943,roughness:.7});
 function oval(parent,x,y,z,sx,sy,sz,material=brown){const m=new T.Mesh(new T.SphereGeometry(1,16,12),material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
 function bone(parent,a,b,r1,r2,material=brown){const delta=new T.Vector3().subVectors(b,a);const m=new T.Mesh(new T.CylinderGeometry(r2,r1,delta.length(),10),material);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());parent.add(m);return m;}
 // A lean, deep-chested sporting dog, with a tucked waist and long muzzle.
 oval(dog,0,.94,.03,.255,.30,.62);
 oval(dog,0,.99,-.34,.27,.38,.31);
 oval(dog,0,.98,.47,.24,.27,.25);
 bone(dog,new T.Vector3(0,1.04,-.42),new T.Vector3(0,1.36,-.64),.18,.15);
 oval(dog,0,1.39,-.72,.18,.205,.25,dark);
 oval(dog,0,1.33,-.94,.13,.12,.24,brown);
 oval(dog,0,1.34,-1.145,.105,.075,.065,nose);
 oval(dog,0,1.245,-.94,.105,.045,.19,dark);
 for(const side of [-1,1]){
  const ear=oval(dog,side*.175,1.245,-.64,.065,.235,.125,dark);ear.rotation.z=side*.12;
  oval(dog,side*.157,1.445,-.855,.031,.034,.035,eye);
  oval(dog,side*.17,1.457,-.87,.009,.01,.009,new T.MeshBasicMaterial({color:0xf5e8cd}));
 }
 const ring=new T.Mesh(new T.TorusGeometry(.163,.027,8,24),collar);ring.position.set(0,1.235,-.56);ring.rotation.x=.7;dog.add(ring);
 const legs=[];
 for(const x of [-.18,.18])for(const z of [-.37,.45]){
  const hip=new T.Group();hip.position.set(x,.98,z);dog.add(hip);legs.push(hip);
  const rear=z>0;
  oval(hip,0,-.12,.015,.095,rear?.22:.25,.105);
  bone(hip,new T.Vector3(0,-.18,0),new T.Vector3(0,-.53,rear?.10:0),.064,.045);
  bone(hip,new T.Vector3(0,-.53,rear?.10:0),new T.Vector3(0,-.84,-.025),.045,.031);
  oval(hip,0,-.88,-.065,.067,.055,.11);
 }
 const tail=new T.Group();tail.position.set(0,1.08,.62);dog.add(tail);
 bone(tail,new T.Vector3(),new T.Vector3(0,.15,.46),.052,.018);
 dog.scale.setScalar(.88);dog.position.set(2,0,5);return {dog,legs,tail};
}
