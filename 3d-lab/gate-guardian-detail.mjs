// Static guardian detail layer for existing jade Dragon Gate sculptures.
// Does not change the gate architecture or living dragon animation.
// All positions are metres, anchored to the supplied original guardian spine.
const TAU=Math.PI*2;
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const d=Math.hypot(...a);if(d<1e-8)throw new RangeError('degenerate frame');return mul(a,1/d);};
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const presets=Object.freeze({Low:[18,8],Medium:[36,12],High:[64,16]});
function sampler(points){
 if(points.length<2||points.some(p=>p.length!==3||!p.every(Number.isFinite)))throw new RangeError('invalid spine');
 const lengths=[0];for(let i=1;i<points.length;i++){const d=Math.hypot(...sub(points[i],points[i-1]));if(d<1e-6)throw new RangeError('duplicate spine point');lengths.push(lengths[i-1]+d);}
 const total=lengths.at(-1);
 return {total,sample(t){const d=Math.max(0,Math.min(1,t))*total;let i=1;while(i<points.length-1&&lengths[i]<d)i++;
 return {p:mix(points[i-1],points[i],(d-lengths[i-1])/(lengths[i]-lengths[i-1])),axis:unit(sub(points[i],points[i-1]))};}};
}
export function guardianScales({spine,radiusAt=()=>1,quality='High',front=[0,0,1]}){
 const [rows,cols]=presets[quality]??presets.Medium,{total,sample}=sampler(spine),out=[];
 let last=unit(front);
 for(let i=0;i<rows;i++){
 const t=(i+.5)/rows,{p,axis}=sample(t),r=radiusAt(t);
 if(!Number.isFinite(r)||r<=0)throw new RangeError('invalid radius');
 let v=sub(last,mul(axis,dot(last,axis)));
 if(Math.hypot(...v)<1e-5){const fallback=Math.abs(axis[1])<.8?[0,1,0]:[1,0,0];v=sub(fallback,mul(axis,dot(fallback,axis)));}
 const normal=unit(v),side=unit(cross(axis,normal));last=normal;
 for(let j=0;j<cols;j++){
 const a=(j+(i%2)*.5)*TAU/cols,n=add(mul(normal,Math.cos(a)),mul(side,Math.sin(a)));
 const across=unit(cross(n,axis));
 out.push({position:add(p,mul(n,r*.99)),normal:n,axis,across,width:TAU*r/cols*.87,length:total/rows*1.18,relief:r*.065,t});
 }}
 return out;
}
// A carved pointed scale with a raised spine and recessed edge.
// Local X: across body, Y: outward, Z: along the original spine.
export function carvedScaleGeometry(){
 return {positions:new Float32Array([0,0,-.5,-.5,0,-.13,-.36,0,.23,0,0,.65,.36,0,.23,.5,0,-.13,0,1,.03]),indices:new Uint16Array([0,6,1,1,6,2,2,6,3,3,6,4,4,6,5,5,6,0])};
}
// Artist-facing guide curves for brows, whiskers, horn forks and flowing mane.
// Use existing head frame, not a new live-dragon head. These are additive
// carving curves, to be fitted against the original jaw/eye geometry.
export function guardianHeadRelief({origin,forward,up,headLength}){
 if(!Number.isFinite(headLength)||headLength<=0)throw new RangeError('invalid head size');
 const f=unit(forward),right=unit(cross(up,f)),u=unit(cross(f,right));
 const world=(x,y,z)=>add(origin,mul(add(add(mul(right,x),mul(u,y)),mul(f,z)),headLength));
 const out=[];
 const curve=(name,side,coords,r)=>out.push({name,side,points:coords.map(([x,y,z])=>world(x*side,y,z)),radius:headLength*r});
 for(const s of [-1,1]){
 curve('brow',s,[[.29,.12,.32],[.36,.24,.15],[.35,.27,-.06],[.27,.19,-.25]],.035);
 curve('whisker',s,[[.23,-.12,.48],[.43,-.10,.65],[.63,-.23,.52],[.77,-.08,.29],[.84,.12,.12]],.022);
 curve('horn',s,[[.18,.22,-.18],[.23,.40,-.27],[.27,.61,-.43],[.36,.69,-.66]],.047);
 curve('hornFork',s,[[.27,.52,-.39],[.43,.55,-.48],[.54,.67,-.56]],.026);
 for(let i=0;i<4;i++)curve('mane',s,[[.28,.15-i*.10,-.18],[.46,.20-i*.12,-.35],[.53,.09-i*.13,-.56],[.42,-.05-i*.12,-.78]],.032-i*.003);
 }
 return out;
}
// Instanced scales: one draw per guardian, shared caller-owned material.
// Call during construction; no per-frame geometry updates or uploads.
export function attachGuardianScales(T,parent,material,options){
 const sites=guardianScales(options),data=carvedScaleGeometry(),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(data.positions,3));g.setIndex(new T.BufferAttribute(data.indices,1));g.computeVertexNormals();
 const mesh=new T.InstancedMesh(g,material,sites.length),m=new T.Matrix4();
 for(let i=0;i<sites.length;i++){const s=sites[i],a=mul(s.across,s.width),b=mul(s.normal,s.relief),c=mul(s.axis,s.length),p=s.position;
 m.set(a[0],b[0],c[0],p[0],a[1],b[1],c[1],p[1],a[2],b[2],c[2],p[2],0,0,0,1);mesh.setMatrixAt(i,m);}
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.name='Static guardian carved jade scales';mesh.receiveShadow=true;mesh.castShadow=false;parent.add(mesh);
 return {mesh,dispose(){parent.remove(mesh);g.dispose();}};
}
