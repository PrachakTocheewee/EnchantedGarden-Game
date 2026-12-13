// Static shaped rock bed beneath existing water ribbons. Metres; +Y up.
// Fit to water mesh, never let the rock surface protrude through the curtain.
// Candidate for game integration, not an approved rendered asset.
import {valley,terrainHeight} from './valley-600-layout.mjs';
import {sanctuaryWaterMeshes} from './sanctuary-water-ribbon.mjs';
import {sanctuaryRockUvPerMetre,sanctuarySurfaceTint} from './sanctuary-surface-style.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const noise=(x,z)=>.55*Math.sin(x*.79+z*.31)+.30*Math.sin(x*1.81-z*.94)+.15*Math.cos(x*3.22+z*2.07);
export function channelRockBed(ribbon,{layout=valley}={}){
 const {positions:water,rows,stride}=ribbon;
 if(rows<2||stride<2||water.length!==rows*stride*3)throw new RangeError('invalid water ribbon');
 const positions=[],uvs=[],colors=[],indices=[],topCount=rows*stride,fall=ribbon.id==='dragon-gate-falls';
 const push=(x,y,z,wet)=>{positions.push(x,y,z);uvs.push(x*sanctuaryRockUvPerMetre,-z*sanctuaryRockUvPerMetre);const n=noise(x,z);colors.push(...sanctuarySurfaceTint('rock',wet,.5+.5*n));};
 for(let i=0;i<topCount;i++){
 const x=water[i*3],y=water[i*3+1],z=water[i*3+2],u=(i%stride)/(stride-1);
 // A subtle irregular bed, slightly deeper along the centre.
 const depth=(fall?.36:.55)+.16*Math.sin(Math.PI*u)+.09*noise(x,z);
 push(x,y-depth,z,1);
 }
 // Add continuous sides and end caps down into existing ground. This closes
 // the visible gap between the old terrain and the elevated channel bed.
 const boundary=[];
 for(let k=0;k<stride;k++)boundary.push(k);
 for(let r=1;r<rows;r++)boundary.push(r*stride+stride-1);
 for(let k=stride-2;k>=0;k--)boundary.push((rows-1)*stride+k);
 for(let r=rows-2;r>=1;r--)boundary.push(r*stride);
 for(const j of boundary){
 const x=positions[3*j],y=positions[3*j+1],z=positions[3*j+2];
 push(x,Math.min(y-.24,terrainHeight(x,z,layout)-.18),z,.52);
 }
 for(let i=0;i<ribbon.indices.length;i++)indices.push(ribbon.indices[i]);
 for(let i=0;i<boundary.length;i++){
 const j=(i+1)%boundary.length,a=boundary[i],b=boundary[j],c=topCount+i,d=topCount+j;
 indices.push(a,b,c,b,d,c);
 }
 return {id:ribbon.id,positions:new Float32Array(positions),uvs:new Float32Array(uvs),colors:new Float32Array(colors),indices:new Uint32Array(indices),topCount,boundaryCount:boundary.length};
}
export function sanctuaryRockBeds({layout=valley,quality='Medium'}={}){
 const w=sanctuaryWaterMeshes(layout,quality);
 return [...w.feeder,w.inlet,w.waterfall,w.outlet].map(r=>channelRockBed(r,{layout}));
}
// Material is owned by caller, ideally a shared licensed rock PBR map.
// Geometry batches per channel; no per-frame allocations or deformation.
export function buildChannelRockBeds(T,parent,material,options={}){
 const data=sanctuaryRockBeds(options),meshes=[];
 const mat=material.clone();mat.vertexColors=true;
 for(const d of data){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(d.positions,3));
 g.setAttribute('uv',new T.BufferAttribute(d.uvs,2));
 g.setAttribute('color',new T.BufferAttribute(d.colors,3));
 const Index=d.positions.length/3<=65536?Uint16Array:Uint32Array;
 g.setIndex(new T.BufferAttribute(new Index(d.indices),1));g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.Mesh(g,mat);m.name='Rock bed: '+d.id;m.receiveShadow=true;m.castShadow=d.id==='dragon-gate-falls';parent.add(m);meshes.push(m);
 }
 return {meshes,dispose(){for(const m of meshes){parent.remove(m);m.geometry.dispose();}mat.dispose();}};
}
