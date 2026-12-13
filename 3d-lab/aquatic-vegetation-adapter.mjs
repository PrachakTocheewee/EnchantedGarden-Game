// Build aquatic vegetation using existing scene materials, not a new palette.
// Only for the metre-scale sanctuary layout. Caller must remove old plant batch
// when enabling this replacement; do not duplicate the legacy pond plants.
import {aquaticSites,aquaticLeafGeometry,aquaticBlossomGeometry} from './aquatic-plant-detail.mjs';
import {valley} from './valley-600-layout.mjs';
export function aquaticBatchPlan(sites){
 const batches=new Map();
 const put=(key,kind,stage,site)=>{
  if(!batches.has(key))batches.set(key,{key,kind,stage,sites:[]});
  batches.get(key).sites.push(site);
 };
 for(const s of sites){
  put(s.kind,s.kind,null,s);
  if(s.stage)put(s.kind+':'+s.stage,s.kind,s.stage,s);
 }
 return [...batches.values()];
}
export function buildAquaticVegetation(T,parent,{layout=valley,quality='Medium',materials,seed=20261213}={}){
 const sites=aquaticSites({layout,quality,seed}),plan=aquaticBatchPlan(sites);
 for(const b of plan)if(!(b.stage?materials?.petal:materials?.[b.kind]))throw new Error('Missing aquatic material: '+b.key);
 const group=new T.Group(),owned=[],geometries=[],batches=[];
 const pos=new T.Vector3(),scale=new T.Vector3(),q=new T.Quaternion(),axis=new T.Vector3(0,1,0),matrix=new T.Matrix4(),color=new T.Color();
 const materialCache=new Map();
 function material(b){
  const key=b.stage?'petal':b.kind;
  if(!materialCache.has(key)){
   const m=materials[key].clone();m.side=T.DoubleSide;owned.push(m);materialCache.set(key,m);
  }return materialCache.get(key);
 }
 function make(data){const g=new T.BufferGeometry();geometries.push(g);g.setAttribute('position',new T.BufferAttribute(data.positions,3));g.setAttribute('uv',new T.BufferAttribute(data.uvs,2));g.setIndex(new T.BufferAttribute(data.indices,1));g.computeVertexNormals();g.computeBoundingSphere();return g;}
 try{
 for(const b of plan){
  const geometry=make(b.stage?aquaticBlossomGeometry(b.kind,b.stage,quality):aquaticLeafGeometry(b.kind,quality));
  const mesh=new T.InstancedMesh(geometry,material(b),b.sites.length);batches.push(mesh);
  for(let i=0;i<b.sites.length;i++){
   const s=b.sites[i],offset=b.stage?(b.kind==='lotus'?.09:.025):0;
   pos.set(s.x,s.y+offset,s.z);scale.setScalar(s.scale);q.setFromAxisAngle(axis,s.rotation);matrix.compose(pos,q,scale);mesh.setMatrixAt(i,matrix);
   const tint=.91+.09*(.5+.5*Math.sin(s.phase));color.setRGB(tint,tint,tint);mesh.setColorAt(i,color);
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=false;mesh.receiveShadow=true;group.add(mesh);
 }
 }catch(err){for(const b of batches)b.dispose?.();for(const g of geometries)g.dispose();for(const m of owned)m.dispose();throw err;}
 parent.add(group);let disposed=false;
 return {group,sites,batches,dispose(){if(disposed)return;disposed=true;parent.remove(group);for(const b of batches)b.dispose?.();for(const g of geometries)g.dispose();for(const m of owned)m.dispose();}};
}
