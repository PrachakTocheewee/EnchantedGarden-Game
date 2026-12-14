import {createWaterLab,sampleRoute} from './water.mjs';
import {valley,pondDepth} from '../3d-lab/valley-600-layout.mjs';
function check(condition,msg){if(!condition)throw Error(msg);}
const rocks=[{x:39,z:36,radius:1.4},{x:41,z:51,radius:2}];
const lab=createWaterLab({rocks}),fish=lab.fish;
check(fish.length===12&&new Set(fish.map(f=>f.profile.id)).size===12,'roster');
check(fish.filter(f=>f.profile.pattern==='solid').map(f=>f.profile.id).join()==='platinum,karasu','solids');
const a=createWaterLab(),b=createWaterLab();
for(let i=0;i<60;i++)a.update(1/60);
for(let i=0;i<30;i++)b.update(1/30);
check(JSON.stringify(a.fish)===JSON.stringify(b.fish),'frame independent');
a.touch(a.fish[0].x+1,a.fish[0].z);
a.update(.2);b.update(.2);
check(a.fish[0].heading!==b.fish[0].heading,'touch');
a.setOwned(0,false);
const before=JSON.stringify(a.fish[0]);
a.update(.1);
check(before===JSON.stringify(a.fish[0]),'morph ownership');
check(!a.touch(999,0),'outside');
const pt=lab.ascent(0),end=lab.ascent(1);
check(pt.z===valley.foot.z&&end.y===valley.crest.y&&end.z===valley.crest.z,'route');
for(const route of valley.routes)for(let i=1;i<=100;i++)
 check(sampleRoute(route,i/100).y<=sampleRoute(route,(i-1)/100).y,'downstream');
let clearance=Infinity;
for(let i=0;i<10800;i++){
 if(i%90===0)for(let d=0;d<3;d++)lab.touch(fish[d].x+1,fish[d].z,'dragon');
 lab.update(1/60,fish[0]);
 for(const f of fish){
  check(f.y<=-.19&&f.y>=-pondDepth(f.x,f.z)+.159,'depth');
  for(const r of rocks)clearance=Math.min(clearance,Math.hypot(f.x-r.x,f.z-r.z)-r.radius-.58*f.profile.scale);
  for(const q of fish)if(q.id<f.id)check(Math.hypot(f.x-q.x,f.z-q.z)>=.58*(f.profile.scale+q.profile.scale),'fish overlap');
 }
}
check(clearance>=0,'rock overlap');
check(lab.rings.length===32&&lab.wakes.length===16&&lab.wakes.every(Number.isFinite),'uniform bounds');
console.log('PASS 10800 steps, minimum rock clearance (m)',clearance);
