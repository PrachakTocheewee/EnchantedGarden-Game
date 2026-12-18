// World-space root clearance against the approved valley's waterways, paths and gate.
// This guard is intentionally independent of Three.js so placement can be checked
// before any renderer builder allocates or mounts geometry.
function finitePoint(p,label){
  if(!p||![p.x,p.y,p.z].every(Number.isFinite)) throw new TypeError(label+' requires finite x/y/z');
}
function pointSegmentDistance(x,z,a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-(a.x+t*dx),z-(a.z+t*dz));
}
function validateRoute(route,label){
  if(!Array.isArray(route?.points)||route.points.length<2||!Number.isFinite(route.width)||route.width<=0)
    throw new TypeError('invalid '+label+' corridor contract: '+(route?.id??'unnamed'));
  route.points.forEach((p,i)=>finitePoint(p,label+' point '+i));
}
function routeDistance(x,z,points){
  let best=Infinity;
  for(let i=1;i<points.length;i++) best=Math.min(best,pointSegmentDistance(x,z,points[i-1],points[i]));
  return best;
}
export function checkSanctuaryRootClearance(point,rootRadius,{
  layout,paths=[],margin=1.25,gateDepth=8
}={}){
  finitePoint(point,'root position');
  if(!Number.isFinite(rootRadius)||rootRadius<0) throw new RangeError('rootRadius must be non-negative');
  if(!layout||!Array.isArray(layout.routes)||!layout.gate) throw new TypeError('approved valley layout with routes and gate is required');
  if(!Array.isArray(paths)) throw new TypeError('paths must be an array');
  if(!Number.isFinite(margin)||margin<0||!Number.isFinite(gateDepth)||gateDepth<0) throw new RangeError('invalid clearance settings');
  const gate=layout.gate;
  if(![gate.x,gate.z,gate.width].every(Number.isFinite)||gate.width<=0)
    throw new TypeError('invalid Dragon Gate clearance anchor');
  const radius=rootRadius+margin,blockers=[];
  for(const route of layout.routes){
    validateRoute(route,'water route');
    const distance=routeDistance(point.x,point.z,route.points);
    const required=radius+route.width*.5;
    if(distance<required) blockers.push({type:'water',id:route.id,distance,required});
  }
  for(const path of paths){
    validateRoute(path,'path');
    const distance=routeDistance(point.x,point.z,path.points),required=radius+path.width*.5;
    if(distance<required) blockers.push({type:'path',id:path.id??'unnamed',distance,required});
  }
  const dx=Math.max(Math.abs(point.x-gate.x)-gate.width*.5,0);
  const dz=Math.max(Math.abs(point.z-gate.z)-gateDepth,0);
  const gateDistance=Math.hypot(dx,dz);
  if(gateDistance<radius) blockers.push({type:'dragon-gate',distance:gateDistance,required:radius});
  return {clear:blockers.length===0,blockers};
}
export function createSanctuaryPlacementGuard(options){
  return (point,rootRadius)=>checkSanctuaryRootClearance(point,rootRadius,options).clear;
}
