// Candidate replacement for V36 src/3d-lab/pond-plant-profile.js.
// Same export, same site shape and existing InstancedMesh renderer.
import {pondDepth} from './forest-water-profile.js';
export function pondPlantSites(p,quality,random){
 const n=quality==='Low'?26:quality==='High'?60:44,out=[];
 const groups=[{a:.34,w:.50,r:.85},{a:1.24,w:.63,r:.88},{a:4.65,w:.43,r:.87},{a:5.54,w:.60,r:.89}];
 for(let i=0;i<n*3&&out.length<n;i++){
  const g=groups[i%groups.length],angle=g.a+(random()-.5)*g.w;
  const r=Math.max(.78,Math.min(.94,g.r+(random()-.5)*.14));
  const x=p[0]+Math.cos(angle)*p[2]*r,z=p[1]+Math.sin(angle)*p[3]*r,depth=pondDepth(x,z,p);
  const size=.14+Math.pow(random(),1.4)*.32,rotation=random()*Math.PI*2,flower=random()<.32;
  if(depth<=.08||depth>=1.5)continue;
  if(out.some(s=>Math.hypot(x-s.x,z-s.z)<.70*(s.size+size)))continue;
  out.push({x,z,depth,size,angle:rotation,flower});
 }
 return out;
}
