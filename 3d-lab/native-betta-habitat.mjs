// Renderer-neutral Betta splendens habitat adapter.
// V36 pond dimensions and flow are injected by the caller: never assume the
// separate 600 m sanctuary blockout is the live runtime pond.
import {bettaProfiles,bettaLocalPose} from './betta-habitat.mjs';
const TAU=2*Math.PI,GOLDEN=2.399963229728653;
export const nativeBettaProfiles=bettaProfiles;
function validPond(p){return p&&[p.x,p.z,p.rx,p.rz,p.level].every(Number.isFinite)&&p.rx>0&&p.rz>0;}
export function nativeBettaPose(anchor,seconds,out={}){
 const pose=bettaLocalPose(anchor,seconds,anchor.index??0);
 Object.assign(out,pose);return out;
}
export function nativeBettaAnchors({pond,depthAt,flowAt=()=>0,clearanceAt=()=>false,minDepth=.2,maxDepth=1,maxFlow=.22,minSeparation=1.05,territoryRadius=.6}={}){
 if(!validPond(pond)||typeof depthAt!=='function'||typeof flowAt!=='function'||typeof clearanceAt!=='function')throw new TypeError('V36 pond profile, depthAt, flowAt and clearanceAt are required');
 if(!(minDepth>=0&&maxDepth>minDepth&&minSeparation>0&&territoryRadius>0))throw new RangeError('invalid betta habitat limits');
 const out=[];
 for(let attempt=0;attempt<1200&&out.length<bettaProfiles.length;attempt++){
  const angle=attempt*GOLDEN,r=.70+(attempt%8)*.025,x=pond.x+pond.rx*r*Math.cos(angle),z=pond.z+pond.rz*r*Math.sin(angle);
  if(Math.hypot((x-pond.x)/pond.rx,(z-pond.z)/pond.rz)>.90||clearanceAt(x,z))continue;
  const depth=depthAt(x,z),flow=flowAt(x,z);
  if(!Number.isFinite(depth)||depth<minDepth||depth>maxDepth||!Number.isFinite(flow)||flow>maxFlow)continue;
  if(out.some(a=>Math.hypot(a.x-x,a.z-z)<minSeparation))continue;
  const index=out.length,profile=bettaProfiles[index],anchor={id:profile.id,index,x,z,y:pond.level-Math.min(.15,depth*.45),depth,territoryRadius,habitat:'sheltered-vegetated-margin',flow:'slow',profile};
  let safe=true;
  for(let j=0;j<64;j++){
   const pose=bettaLocalPose(anchor,j*40/64,index),radius=Math.hypot((pose.x-pond.x)/pond.rx,(pose.z-pond.z)/pond.rz),d=depthAt(pose.x,pose.z),v=flowAt(pose.x,pose.z);
   if(radius>=.94||!Number.isFinite(d)||d<minDepth||d>maxDepth||!Number.isFinite(v)||v>maxFlow||clearanceAt(pose.x,pose.z)){safe=false;break;}
  }
  if(safe)out.push(Object.freeze(anchor));
 }
 if(out.length!==bettaProfiles.length)throw new Error('V36 pond profile cannot safely fit all 16 bettas; placed '+out.length);
 return Object.freeze(out);
}
