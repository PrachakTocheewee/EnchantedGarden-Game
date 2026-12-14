// Candidate replacement for V36 src/3d-lab/pond-plant-profile.js.
// Preserve existing seeded locations; add sparse smaller plants only in free shallows.
import {pondDepth} from './forest-water-profile.js';
export function pondPlantSites(p,quality,random){
 const n=quality==='Low'?18:quality==='High'?42:30,out=[];
 const angles=[.34,1.24,4.65,5.54];
 for(let i=0;i<n;i++){
  const angle=angles[i%4]+(random()-.5)*.62,r=.78+random()*.14;
  const x=p[0]+Math.cos(angle)*p[2]*r,z=p[1]+Math.sin(angle)*p[3]*r,depth=pondDepth(x,z,p);
  if(depth>.08&&depth<1.5)out.push({x,z,depth,size:.18+random()*.23,angle:random()*6.283,flower:i%3===0});
 }
 const extra=quality==='Low'?6:quality==='High'?18:12,target=out.length+extra;
 for(let i=0;i<extra*12&&out.length<target;i++){
  const angle=angles[i%4]+(random()-.5)*.66,r=.80+random()*.14;
  const x=p[0]+Math.cos(angle)*p[2]*r,z=p[1]+Math.sin(angle)*p[3]*r,depth=pondDepth(x,z,p);
  const size=.10+Math.pow(random(),1.5)*.22,rotation=random()*Math.PI*2,flower=random()<.30;
  if(depth<=.08||depth>=1.5||out.some(s=>Math.hypot(s.x-x,s.z-z)<.85*(s.size+size)))continue;
  out.push({x,z,depth,size,angle:rotation,flower});
 }
 return out;
}
