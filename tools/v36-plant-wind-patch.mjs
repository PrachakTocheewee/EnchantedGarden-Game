// Preserve V36 shader and timing. Include wind displacement in instance bounds.
export const WIND_BOUNDS_HELPER=`function expandWindBounds(mesh,mode){
 let padding=.24*1.2*1.2*Math.hypot(1,.82);
 if(mode==='leaf'){
  padding=0;const a=mesh.instanceMatrix.array;
  for(let i=0;i<mesh.count;i++){
   const k=i*16,x=Math.hypot(a[k],a[k+1],a[k+2]),z=Math.hypot(a[k+8],a[k+9],a[k+10]);
   padding=Math.max(padding,1.4*1.4*(.095*.82*x+(.16+.065)*z));
  }
 }
 mesh.computeBoundingSphere();mesh.computeBoundingBox();
 if(mesh.boundingSphere&&!mesh.boundingSphere.isEmpty())mesh.boundingSphere.radius+=padding;
 if(mesh.boundingBox&&!mesh.boundingBox.isEmpty())mesh.boundingBox.expandByScalar(padding);
 return padding;
}`;
function once(s,a,b){if(s.split(a).length!==2)throw Error('Expected one V36 wind anchor: '+a);return s.replace(a,b);}
export function patchPlantWind(s){
 s=once(s,'export function windBatch(mesh,items,mode){',WIND_BOUNDS_HELPER+'\nexport function windBatch(mesh,items,mode){');
 s=once(s," install(mesh.material,mode);", " install(mesh.material,mode);\n expandWindBounds(mesh,mode);");
 return once(s,'side:mesh.material.side});install(d,mode);','side:mesh.material.side,map:mesh.material.map,alphaMap:mesh.material.alphaMap,alphaTest:mesh.material.alphaTest,opacity:mesh.material.opacity});install(d,mode);');
}
