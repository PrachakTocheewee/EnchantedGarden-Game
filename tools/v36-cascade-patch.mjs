// Retain every original rock transform and random draw. Batch in spatial
// cells so offscreen parts of the long river can still be culled.
export const CASCADE_ROCK_HELPER=`function createCascadeRockBatch(T,group,geometry,material,rnd){
 const cells=new Map(),dummy=new T.Object3D();
 return {
  add(px,py,pz,sx,sy,sz){
   const key=Math.floor(px/8)+':'+Math.floor(pz/8),row=[px,py,pz,sx,sy,sz,rnd()*6.28];
   if(!cells.has(key))cells.set(key,[]);cells.get(key).push(row);
  },
  finish(){const batches=[];
   for(const rows of cells.values()){
    const mesh=new T.InstancedMesh(geometry,material,rows.length);mesh.name='Cascade bank rocks';
    rows.forEach(([x,y,z,sx,sy,sz,yaw],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.computeBoundingBox();mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);batches.push(mesh);
   }return batches;
  }
 };
}`;
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected one V36 cascade anchor: '+a);return s.replace(a,b);}
export function patchCascadeRenderer(s){
 s=once(s,'export function buildCascade(parent,x,z,quality,stone,pond){',CASCADE_ROCK_HELPER+'\nexport function buildCascade(parent,x,z,quality,stone,pond){');
 s=once(s,'const rock=(px,py,pz,sx,sy,sz)=>{const m=new T.Mesh(rockGeo,stone);m.position.set(px,py,pz);m.scale.set(sx,sy,sz);m.rotation.y=rnd()*6.28;m.castShadow=true;m.receiveShadow=true;group.add(m)};', 'const rockBuilder=createCascadeRockBatch(T,group,rockGeo,stone,rnd),rock=rockBuilder.add;');
 s=once(s,' // Build the curved cascade bed once.',' const rockBatches=rockBuilder.finish();\n // Build the curved cascade bed once.');
 s=once(s,' const rings=[];for(let i=0;i<4;i++){',' // Mark only changing buffers dynamic; mistKind stays static.\n for(const name of [\'position\',\'foamLife\'])foamGeo.attributes[name].setUsage(T.DynamicDrawUsage);\n for(const name of [\'position\',\'mistAlpha\',\'mistSize\'])mistGeo.attributes[name].setUsage(T.DynamicDrawUsage);\n patches.instanceMatrix.setUsage(T.DynamicDrawUsage);\n const rings=[];for(let i=0;i<4;i++){');
 return once(s,'foamMap.dispose();patches.dispose();moss.dispose();boulderBatch.dispose()','foamMap.dispose();patches.dispose();moss.dispose();boulderBatch.dispose();rockBatches.forEach(m=>m.dispose())');
}
