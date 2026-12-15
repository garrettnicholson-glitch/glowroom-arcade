import * as T from './vendor/three.js';
// A distinct organic skeleton: crouched legs, long forearms and oversized faces.
export function buildPrimalUnit({g,type,side,mesh,box,cyl,mat}){
 const skin=mat(type===2?'#746f55':side<0?'#8a9371':'#9b8069'),bone=mat('#cfbf8f'),hide=mat('#544737'),stone=mat('#686b63'),eye=new T.MeshStandardMaterial({color:side<0?'#e4dc90':'#edaa69',emissive:side<0?'#b6a94c':'#bb6536',emissiveIntensity:.6});const materials=[skin,bone,hide,stone,eye],arms=[],legs=[];
 const body=new T.Group();g.add(body);body.position.set(-.2,1.25,0);const chest=mesh(new T.SphereGeometry(.53,10,8),skin,0,0,0,body);chest.scale.set(.9,1.2,.85);const hump=mesh(new T.SphereGeometry(.42,9,7),skin,-.38,.25,0,body);hump.scale.set(.9,1.1,1);const skull=mesh(new T.SphereGeometry(.47,12,9),skin,.4,.66,0,body);skull.scale.set(1,.9,1.08);mesh(new T.SphereGeometry(.18,6,5),skin,.83,.57,0,body);box(.11,.08,.53,hide,.78,.79,0,body);
 for(const z of [-.27,.27]){mesh(new T.SphereGeometry(.105,8,6),eye,.8,.76,z,body);const ear=mesh(new T.ConeGeometry(.18,.5,5),skin,.26,.79,z*1.9,body);ear.rotation.x=z<0?-1.1:1.1;const tooth=mesh(new T.ConeGeometry(.055,.2,4),bone,.79,.34,z*.5,body);tooth.rotation.z=Math.PI;}
 for(const z of [-.3,.3]){const leg=new T.Group();leg.position.set(-.15,.62,z);g.add(leg);const thigh=cyl(.17,.62,skin,.03,-.1,0,leg);thigh.rotation.z=-.6;const shin=cyl(.11,.48,skin,.14,-.48,0,leg);shin.rotation.z=.5;const foot=mesh(new T.SphereGeometry(.2,6,5),skin,.35,-.58,0,leg);foot.scale.set(1.7,.5,1);legs.push(leg)}
 for(const z of [-.54,.54]){const arm=new T.Group();arm.position.set(.05,1.45,z);g.add(arm);const upper=cyl(.12,.65,skin,.1,-.26,0,arm);upper.rotation.z=.3;const fore=cyl(.09,.78,skin,.24,-.82,0,arm);fore.rotation.z=.15;mesh(new T.SphereGeometry(.16,6,5),skin,.29,-1.18,0,arm);arms.push(arm)}
 let weapon=new T.Group();arms[1].add(weapon);weapon.position.set(.4,-.9,0);
 if(type===0){cyl(.09,1.25,hide,.12,.2,0,weapon);const club=mesh(new T.DodecahedronGeometry(.32),stone,.12,.85,0,weapon);club.scale.set(.8,1.3,1);box(.08,.5,.6,hide,-.2,-.2,0,body)}
 if(type===1){const sling=mesh(new T.TorusGeometry(.28,.035,4,12,Math.PI*1.7),hide,.2,.22,0,weapon);sling.rotation.y=Math.PI/2;mesh(new T.DodecahedronGeometry(.15),stone,.2,.2,0,weapon);for(let i=0;i<3;i++)mesh(new T.DodecahedronGeometry(.12),stone,-.45,.1-i*.15,.42,body)}
 if(type===2){g.scale.setScalar(1.65);chest.scale.set(1.4,1.2,1.35);hump.scale.set(1.5,1.3,1.5);weapon.position.set(.45,-.65,0);mesh(new T.DodecahedronGeometry(.63),stone,.25,.35,0,weapon);for(let i=0;i<4;i++){const spine=mesh(new T.ConeGeometry(.13,.6,5),bone,-.5,.45+i*.2,(i%2?-.25:.25),body);spine.rotation.z=.5}for(const z of [-.6,.6])mesh(new T.SphereGeometry(.28,6,4),hide,-.1,.25,z,body)}
 const muzzle=box(.01,.01,.01,eye,0,0,0,g);muzzle.visible=false;
 function animate(time,attack){body.rotation.z=-.24-Math.sin(attack*Math.PI)*.25;body.position.y=1.25+Math.sin(time*4)*.04;arms[0].rotation.z=Math.sin(time*4)*.17;arms[1].rotation.z=-Math.sin(attack*Math.PI)*(type===1?2.4:1.9);skull.rotation.z=Math.sin(time*2)*.06;muzzle.visible=false}
 return{torso:body,weapon,muzzle,animate,legs,arms,cape:null,materials};
}
