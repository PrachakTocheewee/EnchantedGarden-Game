// Sanctuary water geometry: one waterfall curtain and one pond outlet.
// Actual mesh buffers for an existing water material, not a fluid simulation.
// The renderer must provide optical materials, animation, masking and QA.
import {valley,pondRadius} from './valley-600-layout.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
function pathSamples(points,step){
 const rows=[];let distance=0;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  const length=Math.hypot(dx,dy,dz),count=Math.max(1,Math.ceil(length/step));
  if(i===1)rows.push({...a,distance:0});
  for(let j=1;j<=count;j++){const t=j/count;rows.push({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),distance:distance+length*t});}
  distance+=length;
 }
 return rows;
}
function outletPoints(layout){
 const a=layout.outlet.points[0],p=layout.pond;
 // Start slightly inside the existing pond to cover the curved shoreline.
 // Same water elevation; renderer must mask the shared surface to avoid z-fighting.
 return [{x:mix(p.x,a.x,.96),z:mix(p.z,a.z,.96),y:p.level},...layout.outlet.points];
}
export function buildWaterRibbon(route,{step=2,across=8,points=route.points,widthAt=()=>route.width}={}){
 if(!Number.isFinite(step)||step<=0||!Number.isInteger(across)||across<1||points.length<2)throw new RangeError('invalid water ribbon resolution');
 const rows=pathSamples(points,step),position=[],uv=[],flow=[],index=[];
 for(let i=0;i<rows.length;i++){
  const p=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)];
  const dx=b.x-a.x,dz=b.z-a.z,mag=Math.hypot(dx,dz);
  if(mag<1e-8)throw new Error('water ribbon requires a horizontal direction');
  const nx=dz/mag,nz=-dx/mag,w=widthAt(p.distance/rows.at(-1).distance);
  if(!Number.isFinite(w)||w<=0)throw new RangeError('invalid water width');
  for(let k=0;k<=across;k++){
   const u=k/across,v=(u-.5)*w;
   position.push(p.x+nx*v,p.y,p.z+nz*v);
   uv.push(u,p.distance);flow.push(dx/mag,dz/mag);
  }
 }
 const stride=across+1;
 for(let i=0;i<rows.length-1;i++)for(let k=0;k<across;k++){
  const a=i*stride+k,b=a+1,c=a+stride,d=c+1;
  index.push(a,c,b,b,c,d);
 }
 return {id:route.id,rows:rows.length,stride,positions:new Float32Array(position),uvs:new Float32Array(uv),flow:new Float32Array(flow),indices:new Uint32Array(index),length:rows.at(-1).distance};
}
export function sanctuaryWaterMeshes(layout=valley,quality='High'){
 const step=quality==='Low'?4:quality==='Medium'?2.5:1.5,across=quality==='Low'?4:quality==='Medium'?8:12;
 const feeder=layout.tributaries.map(r=>buildWaterRibbon(r,{step,across,widthAt:t=>r.width*(.82+.18*Math.sin(t*Math.PI/2))}));
 const inlet=buildWaterRibbon(layout.confluence,{step,across,widthAt:t=>layout.scale.fallsWidth*(.68+.32*clamp(t,0,1))});
 const waterfall=buildWaterRibbon(layout.waterfall,{step:step*.5,across});
 const outlet=buildWaterRibbon(layout.outlet,{step,across,points:outletPoints(layout)});
 return {feeder,inlet,waterfall,outlet,impact:{x:layout.foot.x,z:layout.foot.z,y:layout.pond.level,width:layout.scale.fallsWidth,insidePond:pondRadius(layout.foot.x,layout.foot.z,layout)<1}};
}
export function waterBufferGeometry(T,data){
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(data.positions,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(data.uvs,2));
 geo.setAttribute('flowDirection',new T.Float32BufferAttribute(data.flow,2));
 const Index=data.positions.length/3<=65536?Uint16Array:Uint32Array;
 geo.setIndex(new T.BufferAttribute(new Index(data.indices),1));geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
