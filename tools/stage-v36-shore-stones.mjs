// Exact V36 patch: continuous normals for radially weathered shore stones.
// Preserve UVs, geometry positions, instance counts, and shared photo material.
import {readFileSync,writeFileSync,copyFileSync,existsSync,constants} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const original='eb9688a5dd2f35703e921fad125f255b6fc2537a';
const sha=b=>createHash('sha1').update(b).digest('hex');
export const helper=`// Tangential derivative of the radial weathering profile. Adjacent faces
// evaluate identical normals at shared directions, without merging UV seams.
export function weatheredStoneNormal(x,y,z,variant=0,out=[0,0,0]){
 const l=Math.hypot(x,y,z);x/=l;y/=l;z/=l;
 const tx=Math.abs(y)<.9?z:0,ty=Math.abs(y)<.9?0:z,tz=Math.abs(y)<.9?-x:-y;
 const tl=Math.hypot(tx,ty,tz),a=tx/tl,b=ty/tl,c=tz/tl;
 const d=y*c-z*b,e=z*a-x*c,f=x*b-y*a,eps=.0005,h=Math.hypot(1,eps);
 const derivative=(u,v,w)=>(stoneSurface((x+eps*u)/h,(y+eps*v)/h,(z+eps*w)/h,variant)-stoneSurface((x-eps*u)/h,(y-eps*v)/h,(z-eps*w)/h,variant))/(2*eps);
 const r=stoneSurface(x,y,z,variant),s=derivative(a,b,c)/r,t=derivative(d,e,f)/r;
 const nx=x-s*a-t*d,ny=y-s*b-t*e,nz=z-s*c-t*f,n=Math.hypot(nx,ny,nz);
 out[0]=nx/n;out[1]=ny/n;out[2]=nz/n;return out;
}
// Contact-based, restrained tint only; do not override the shared PBR maps.
export function shoreWetness(x,z,p,centerY,halfHeight){
 const r=pondRadius(x,z,p),edge=Math.max(0,Math.min(1,(1.035-r)/.06));
 const contact=Math.max(0,Math.min(1,(WATER_LEVEL-centerY+halfHeight)/Math.max(.001,2*halfHeight)));
 return edge*Math.min(1,contact*2);
}`;
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected unique V36 anchor: '+a);return s.replace(a,b);}
export function patchShoreStones(s){
 s=once(s,"import {stoneSurface,shoreStone} from './stone-form.js';","import {stoneSurface,shoreStone} from './stone-form.js';\nimport {pondRadius,WATER_LEVEL} from './forest-water-profile.js';\n"+helper);
 s=once(s,'const g=new T.IcosahedronGeometry(1,detail),a=g.attributes.position;','const g=new T.IcosahedronGeometry(1,detail),a=g.attributes.position,n=g.attributes.normal,tmp=[0,0,0];');
 s=once(s,'a.setXYZ(i,x*f,y*f,z*f);','a.setXYZ(i,x*f,y*f,z*f);\n  weatheredStoneNormal(x,y,z,variant,tmp);n.setXYZ(i,...tmp);');
 s=once(s,'g.computeVertexNormals();g.computeBoundingSphere();','n.needsUpdate=true;a.needsUpdate=true;g.computeBoundingSphere();');
 return once(s,'mesh.setColorAt(i,new T.Color().setHSL(.13+.04*q,.10+.06*q,.72+.20*q));','const wet=shoreWetness(a.x,a.z,p,dummy.position.y,dummy.scale.y),color=new T.Color().setHSL(.13+.04*q,.10+.06*q,.72+.20*q);\n   color.r*=1-.20*wet;color.g*=1-.13*wet;color.b*=1-.10*wet;mesh.setColorAt(i,color);');
}
export function stageShoreStones(root,{apply=false}={}){
 const path=resolve(root,'3d-lab/weathered-stones.js'),old=readFileSync(path);
 if(sha(old)!==original)throw Error('Not exact V36 weathered stones');
 const next=patchShoreStones(old.toString('utf8')),backup=path+'.v36-original';
 if(apply){if(existsSync(backup))throw Error('Backup exists');copyFileSync(path,backup,constants.COPYFILE_EXCL);try{writeFileSync(path,next)}catch(e){copyFileSync(backup,path);throw e;}}
 return {applied:apply,sourceSha1:original,stagedSha1:sha(next)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(!process.argv[2])throw Error('Supply V36 staging root');console.log(JSON.stringify(stageShoreStones(process.argv[2],{apply:process.argv.includes('--apply')}),null,2));}
