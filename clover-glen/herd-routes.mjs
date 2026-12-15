export const inHill=a=>a.x>-28&&a.x<-5&&a.z<-28&&a.z>-39;
export function herdDestination(d,flock,cx,cz,inYard,inPen){
 const goal=d.target;
 if(goal!=='pen'&&flock.some(inPen))return {x:-15,z:12};
 if(goal!=='yard'&&flock.some(inYard))return {x:1,z:0};
 if(goal==='hill'){
  if(flock.some(a=>a.z>-20.8)){
   if(d.crossing!=='north'&&Math.abs(cx-4)>1.5)return {x:4,z:cz>-10?-12:cz};if(d.crossing!=='north'&&cz>-10)return {x:4,z:-12};
   d.crossing='north';return {x:4,z:-25};
  }
  d.crossing=null;if(Math.abs(cx+16)>1.7&&cz>-28)return {x:-16,z:-24};return {x:-16,z:-33};
 }
 if(flock.some(a=>a.z<-16.3)){
  if(flock.some(inHill))return {x:-16,z:-24};
  if(d.crossing!=='south'&&(Math.abs(cx-4)>1.5||cz<-26))return {x:4,z:-24};
  d.crossing='south';return {x:4,z:-12};
 }
 d.crossing=null;
 if(goal==='yard')return cx<7?(Math.abs(cz)>1.7?{x:Math.min(cx+2,5),z:0}:{x:12,z:0}):{x:17,z:0};
 if(goal==='pen'&&cz<16&&Math.abs(cx+15)>1.7)return {x:-15,z:14};
 return {x:-15,z:24};
}
