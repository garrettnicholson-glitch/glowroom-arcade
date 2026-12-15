const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function clearSegment(start,end,canMove){let n=Math.max(1,Math.ceil(distance(start,end)/.65)),p={...start};for(let i=1;i<=n;i++){let next={x:start.x+(end.x-start.x)*i/n,z:start.z+(end.z-start.z)*i/n};if(!canMove(p,next))return false;p=next}return true}
export function findRoute(start,end,canMove){
 const step=1.5,key=(x,z)=>`${x},${z}`,snap=a=>({x:Math.round(a.x/step),z:Math.round(a.z/step)}),a=snap(start),b=snap(end);let frontier=[{...a,g:0,f:0}],seen=new Map(),closed=new Set(),best=null;
 const heuristic=n=>Math.hypot(n.x-b.x,n.z-b.z),world=n=>({x:n.x*step,z:n.z*step});frontier[0].f=heuristic(a);seen.set(key(a.x,a.z),frontier[0]);
 for(let visit=0;frontier.length&&visit<2400;visit++){
  let index=0;for(let i=1;i<frontier.length;i++)if(frontier[i].f<frontier[index].f)index=i;let current=frontier.splice(index,1)[0],k=key(current.x,current.z);if(closed.has(k))continue;closed.add(k);if(!best||heuristic(current)<heuristic(best))best=current;
  if(heuristic(current)<1.2&&clearSegment(world(current),end,canMove)){best=current;break}
  for(let [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){let n={x:current.x+dx,z:current.z+dz},nk=key(n.x,n.z);if(closed.has(nk)||n.x*step<-39||n.x*step>38||n.z*step<-38||n.z*step>33||!clearSegment(world(current),world(n),canMove))continue;let g=current.g+Math.hypot(dx,dz);if(seen.has(nk)&&seen.get(nk).g<=g)continue;let node={...n,g,f:g+heuristic(n),parent:current};seen.set(nk,node);frontier.push(node)}
 }
 let path=[];while(best){path.push(world(best));best=best.parent}path.reverse();if(path.length&&clearSegment(path.at(-1),end,canMove))path.push({...end});return path;
}
export function dogWaypoint(dog,target,dt,canMove){
 if(clearSegment(dog,target,canMove)){dog.route=null;dog.routeGoal=null;return target}
 dog.routeClock=(dog.routeClock||0)-dt;
 if(!dog.routeGoal||dog.routeClock<=0||distance(dog.routeGoal,target)>3){dog.route=findRoute(dog,target,canMove);dog.routeGoal={...target};dog.routeClock=1.8}
 while(dog.route?.length&&distance(dog,dog.route[0])<.85)dog.route.shift();return dog.route?.[0]||target;
}
