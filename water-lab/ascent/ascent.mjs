import {sampleRoute} from '../water.mjs';
import {valley} from '../../3d-lab/valley-600-layout.mjs';

// Use after the morph controller takes ownership at the foot of the falls.
// The controller keeps ownership at the crest. Pass a reusable pose each frame.
export function createAscent(route=valley.waterfall){
  const points=route.points,n=points.length-1;
  if(n<1)throw RangeError('empty waterfall');
  const lengths=new Float64Array(n+1),before={},after={};
  for(let i=0;i<n;i++){
    const a=points[n-i],b=points[n-i-1];
    const len=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    if(!Number.isFinite(len)||len<=0||b.y<a.y)throw RangeError('invalid uphill segment');
    lengths[i+1]=lengths[i]+len;
  }
  const metres=lengths[n];
  function position(d,out){
    let i=0;
    while(i<n-1&&d>lengths[i+1])i++;
    const t=(d-lengths[i])/(lengths[i+1]-lengths[i]);
    return sampleRoute(route,(i+t)/n,out,true);
  }
  function sample(distance,out={}){
    if(!Number.isFinite(distance))throw RangeError('distance');
    const d=Math.min(metres,Math.max(0,distance));
    position(d,out);
    // Smooth orientation over one body length without cutting the corner.
    position(Math.max(0,d-.55),before);
    position(Math.min(metres,d+.55),after);
    const x=after.x-before.x,z=after.z-before.z;
    out.heading=Math.atan2(z,x);
    out.pitch=Math.atan2(after.y-before.y,Math.hypot(x,z));
    out.atCrest=d===metres;
    return out;
  }
  return {metres,sample};
}
