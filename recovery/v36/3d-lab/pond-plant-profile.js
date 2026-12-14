import {pondDepth} from './forest-water-profile.js';
// Keep the waterfall, dragon gate, centre and koi viewing corridor unobstructed.
export function pondPlantSites(p,quality,random){
 const n=quality==='Low'?18:quality==='High'?42:30,out=[];
 for(let i=0;i<n;i++){const group=i%4,angle=[.34,1.24,4.65,5.54][group]+(random()-.5)*.62,r=.78+random()*.14,x=p[0]+Math.cos(angle)*p[2]*r,z=p[1]+Math.sin(angle)*p[3]*r,depth=pondDepth(x,z,p);
 if(depth>.08&&depth<1.5)out.push({x,z,depth,size:.18+random()*.23,angle:random()*6.283,flower:i%3===0});
 }return out;
}
