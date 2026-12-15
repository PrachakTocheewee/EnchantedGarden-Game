import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {scanLayout} from './scan-layout.mjs';
import {gardenSurfaceHeight} from './garden-surface-profile.js';
// Each build owns its resources. No external downloads beyond original Three.js CDN.
function disposeScans(root){
 const gs=new Set(),ms=new Set(),ts=new Set();
 root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material))ms.add(m)});
 for(const m of ms){for(const v of Object.values(m))if(v?.isTexture)ts.add(v);m.dispose()}
 for(const g of gs)g.dispose();for(const t of ts)t.dispose();
}
export function clearScanShore(world){for(const child of [...world.children])if(child.userData.scanShore){world.remove(child);disposeScans(child)}}
export async function addScanShore(world,{pond,quality,pathClear,isCurrent}){
 const plans=scanLayout(pond,quality,(x,z,pad)=>pathClear(x,z)||pathClear(x+pad,z)||pathClear(x-pad,z)||pathClear(x,z+pad)||pathClear(x,z-pad),gardenSurfaceHeight);
 if(!plans.length||!isCurrent())return {rocks:0,ferns:0,triangles:0};
 const loader=new GLTFLoader(), group=new T.Group();group.name='Scanned shoreline PBR';group.userData.scanShore=true;
 const stats={rocks:0,ferns:0,triangles:0};const budget=quality==='High'?195000:95000;
 try{
 for(const [kind,file] of [['rock','rock_moss_set_01.glb'],['fern','fern_02.glb']]){
  const source=(await loader.loadAsync(new URL('./scan-assets/'+file,import.meta.url).href)).scene;
  if(!isCurrent()){disposeScans(source);disposeScans(group);return {rocks:0,ferns:0,triangles:0};}
  // Keep the source attached but invisible to own all source resources, including unused variants.
  source.visible=false;group.add(source);
  source.traverse(o=>{if(!o.isMesh)return;const match=o.name.match(new RegExp('^'+kind+'([0-9]+)$'));if(!match)return;
   const variant=Number(match[1]),geo=o.geometry,mat=o.material,triangles=(geo.index?.count??geo.attributes.position.count)/3;
   geo.computeBoundingBox();const size=geo.boundingBox.getSize(new T.Vector3());const width=Math.max(size.x,size.z);
   if(!Number.isFinite(width)||width<.001)return;
   const selected=plans.filter(p=>p.kind===kind&&p.variant===variant).slice(0,Math.floor((budget-stats.triangles)/triangles));
   if(!selected.length)return;
   const instances=new T.InstancedMesh(geo,mat,selected.length),dummy=new T.Object3D();instances.name='Scanned '+kind+' '+variant;
   selected.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.rotation,0);dummy.scale.setScalar(p.width/width);dummy.updateMatrix();instances.setMatrixAt(i,dummy.matrix)});
   instances.instanceMatrix.needsUpdate=true;instances.castShadow=quality==='High';instances.receiveShadow=true;instances.computeBoundingSphere();group.add(instances);stats.triangles+=triangles*selected.length;stats[kind==='rock'?'rocks':'ferns']+=selected.length;
  });
 }
 if(!isCurrent()){disposeScans(group);return {rocks:0,ferns:0,triangles:0};}
 if(stats.rocks+stats.ferns)world.add(group);else disposeScans(group);return stats;
 }catch(error){disposeScans(group);throw error;}
}
