import {createAscent} from './ascent.mjs';
import {createWaterLab} from '../water.mjs';
import {valley,pondDepth} from '../../3d-lab/valley-600-layout.mjs';
function check(ok,msg){if(!ok)throw Error(msg)}
const path=createAscent(),pose={};
for(const [d,p] of [[-1,valley.foot],[path.metres+1,valley.crest]]){
  check(path.sample(d,pose)===pose&&Math.hypot(pose.x-p.x,pose.y-p.y,pose.z-p.z)<1e-7,'endpoint');
}
check(pose.atCrest,'crest');
let last=path.sample(0);
for(let i=1;i<=600;i++){
  path.sample(i*path.metres/600,pose);
  const bend=valley.waterfall.points[1];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const step=last.y<bend.y&&pose.y>bend.y?dist(last,bend)+dist(bend,pose):dist(last,pose);
  check(Math.abs(step-path.metres/600)<1e-8&&pose.pitch>0&&Math.abs(last.pitch-pose.pitch)<.03,'velocity');
  Object.assign(last,pose);
}
const rocks=[{x:39,z:36,radius:1.4},{x:41,z:51,radius:2}];
const lab=createWaterLab({rocks}),fish=lab.fish;
check(fish.length===12&&new Set(fish.map(f=>f.id)).size===12,'roster');
const solid=fish.filter(f=>f.profile.pattern==='solid');
check(solid.length===2&&solid.some(f=>f.profile.base>0xe00000)&&solid.some(f=>f.profile.base<0x200000),'solid colours');
for(let frame=0;frame<3600;frame++){
  if(frame%30===0){
    const f=fish[frame/30%12];
    lab.touch(f.x+1,f.z,'player');
    for(let j=0;j<3;j++)lab.touch(f.x-j,f.z+1,'dragon');
  }
  lab.update(1/60);
  for(const f of fish){
    check(f.y<=valley.pond.level-.19&&f.y>=valley.pond.level-pondDepth(f.x,f.z)+.16,'depth');
    for(const r of rocks)check(Math.hypot(f.x-r.x,f.z-r.z)>=r.radius+.58*f.profile.scale,'rock');
    for(const b of fish)if(b!==f)check(Math.hypot(f.x-b.x,f.z-b.z)>=.58*(f.profile.scale+b.profile.scale)-1e-8,'fish');
  }
}
