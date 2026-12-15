import * as T from './vendor/three.js';
export function buildVoidbornUnit({g,type,team,trim,black,glow,mesh,box,cyl}){
 const torso=new T.Group();g.add(torso);torso.position.y=2;const legs=[],arms=[],fins=[];const carapace=mesh(new T.OctahedronGeometry(.9,0),team,0,0,0,torso);carapace.scale.set(.6,1.45,1);const head=mesh(new T.ConeGeometry(.45,1.2,5),black,.2,1.35,0,torso);head.rotation.z=-.3;box(.09,.55,.18,glow,.48,1.3,0,torso);const halo=mesh(new T.TorusGeometry(.7,.04,5,24),glow,-.2,1.35,0,torso);halo.rotation.y=Math.PI/2;
 for(const z of [-.42,.42]){const leg=new T.Group();leg.position.set(0,1.3,z);g.add(leg);const thigh=box(.22,.9,.28,team,-.1,-.35,0,leg);thigh.rotation.z=-.35;const shin=box(.15,.9,.21,trim,.02,-1.05,0,leg);shin.rotation.z=.3;mesh(new T.ConeGeometry(.2,.6,4),black,.23,-1.45,0,leg);legs.push(leg)}
 for(const z of [-.8,.8]){const arm=new T.Group();arm.position.set(0,2.5,z);g.add(arm);box(.24,1,.3,team,0,-.4,0,arm);box(.12,.65,.16,glow,.1,-.95,0,arm);arms.push(arm);const fin=mesh(new T.ConeGeometry(.45,2.7,3),trim,-.5,.55,z*1.3,torso);fin.rotation.x=z*.8;fin.rotation.z=.25;fins.push(fin)}
 const weapon=new T.Group();arms[1].add(weapon);weapon.position.set(.4,-.8,0);if(type===0){const blade=mesh(new T.ConeGeometry(.27,2.6,3),glow,.2,.5,0,weapon);blade.rotation.z=-.2}else{box(1.7,.18,.2,black,.8,0,0,weapon);const lance=cyl(.06,2.2,glow,1,.05,0,weapon);lance.rotation.z=Math.PI/2}
 if(type===1){for(let i=0;i<3;i++){const orb=mesh(new T.OctahedronGeometry(.17),glow,-.6,1.2+i*.3,(i-1)*.6,torso);fins.push(orb)}}if(type===2){g.scale.setScalar(1.6);for(let i=0;i<4;i++){const pylon=mesh(new T.ConeGeometry(.32,2,5),black,-.6,.5,(i-1.5)*.55,torso);pylon.rotation.z=.7;fins.push(pylon)}mesh(new T.IcosahedronGeometry(.45,1),glow,.6,.3,0,torso)}
 const muzzle=mesh(new T.ConeGeometry(.3,.9,5),glow,1.9,1.75,.8,g);muzzle.rotation.z=-Math.PI/2;muzzle.visible=false;
 function animate(time,attack){torso.rotation.z=-Math.sin(attack*Math.PI)*.15;halo.rotation.x=time*.3;fins.forEach((f,i)=>f.rotation.y=Math.sin(time*1.7+i)*.13);if(type===2)g.position.y=.35+Math.sin(time*2)*.12}
 return{torso,weapon,muzzle,animate,legs,arms,cape:null};
}
