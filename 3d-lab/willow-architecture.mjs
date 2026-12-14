// Mature weeping willow candidate: irregular arched limbs and fine pendant shoots.
// Metres, local tree space, origin at ground. Not an approved rendered asset.
import {speciesLeafMesh} from './species-leaves.mjs';
import {bindSignatureTreeWind} from './signature-tree-wind.mjs';
const TAU=2*Math.PI;
const plus=(a,b)=>a.map((v,i)=>v+b[i]),minus=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>scale(a,1/(Math.hypot(...a)||1)),lerp=(a,b,t)=>plus(scale(a,1-t),scale(b,t));
const randFor=seed=>{let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
const bez=(a,b,c,d,t)=>plus(plus(scale(a,(1-t)**3),scale(b,3*t*(1-t)**2)),plus(scale(c,3*t*t*(1-t)),scale(d,t**3)));
const samples=(a,b,c,d,n)=>Array.from({length:n+1},(_,i)=>bez(a,b,c,d,i/n));
export const willowBudgets=Object.freeze({Low:{sides:5,shoots:2,leaves:6},Medium:{sides:7,shoots:3,leaves:11},High:{sides:9,shoots:4,leaves:16}});
export function willowArchitecture({seed=79,height=13,quality='High'}={}){
 if(!Number.isFinite(height)||height<5||height>25)throw new RangeError('willow height outside study range');
 const q=willowBudgets[quality]??willowBudgets.Medium,r=randFor(seed),h=height/13,wood=[],leafSites=[];
 const trunk=samples([0,0,0],[.6,3,-.3],[-1.1,7,.4],[.25,12.6,.8],14);
 const pushWood=(kind,path,r0,r1)=>wood.push({kind,points:path.map(p=>scale(p,h)),r0:r0*h,r1:r1*h});
 pushWood('trunk',trunk,.70,.075);
 // Asymmetrical flared roots. Embed ends in terrain during placement.
 for(let i=0;i<7;i++){const a=i*TAU/7+r()*.25,d=1.4+r()*1.6;
 pushWood('root',samples([0,.85,0],[.65*Math.cos(a),.4,.65*Math.sin(a)],[d*.7*Math.cos(a),.1,d*.7*Math.sin(a)],[d*Math.cos(a),-.14,d*Math.sin(a)],5),.25,.035);}
 for(let b=0;b<9;b++){
 const a=b*2.399963+r()*.33,dx=Math.cos(a),dz=Math.sin(a),start=trunk[5+b%6],reach=4.4+r()*3.3;
 const limb=samples(start,plus(start,[dx*1.5,2.6,dz*1.5]),[dx*reach*.68,12.5+r()*1.1,dz*reach*.68],[dx*reach,9.1+r()*1.6,dz*reach],12);
 pushWood('limb',limb,.23+.08*r(),.025);
 for(let j=0;j<8;j++){
 const t=.29+j*.083,idx=Math.min(limb.length-2,Math.floor(t*12)),at=lerp(limb[idx],limb[idx+1],t*12-idx);
 const rr=randFor(seed+1009*b+151*j),ang=a+(j%2?1:-1)*(.32+rr()*.88),x=Math.cos(ang),z=Math.sin(ang),len=1+rr()*1.9;
 const lateral=samples(at,plus(at,[x*len*.4,.65,z*len*.4]),plus(at,[x*len*.75,.3,z*len*.75]),plus(at,[x*len,-.55,z*len]),6);
 pushWood('branchlet',lateral,.037,.008);
 for(let k=0;k<4;k++){
 const rng=randFor(seed+7919*b+127*j+19*k),i=2+k,top=lateral[i],drop=2.3+rng()*4.6,drift=.28+rng()*.95;
 const end=[top[0]+x*drift,Math.max(.65,top[1]-drop),top[2]+z*drift];
 const twig=samples(top,plus(top,[x*.28,-drop*.20,z*.28]),plus(end,[-x*.15,drop*.35,-z*.15]),end,10);
 if(k>=q.shoots)continue;
 pushWood('pendant',twig,.009,.0017);
 for(let l=0;l<q.leaves;l++){
 const rr=randFor(seed+65537*b+4099*j+113*k+17*l);
 // Stable leaf sites across quality tiers: sample the same sequence with fewer entries.
 const t=.08+.88*((l*0.61803398875+.19)%1),u=t*10,ix=Math.floor(u),p=lerp(twig[ix],twig[ix+1],u-ix),angle=a+l*2.399963+rr()*.8;
 const dir=norm([Math.cos(angle)*(.28+rr()*.48),-.72-rr()*.45,Math.sin(angle)*(.28+rr()*.48)]);
 leafSites.push({position:scale(p,h),direction:dir,length:(.075+rr()*.075),tint:.73+rr()*.27,phase:rr()*TAU});
 }
 }
 }
 }
 return {height,quality,wood,leafSites};
}
// Merge every static branch into one tube buffer. UV v is physical arc length.
export function willowWoodBuffer(architecture){
 const sides=(willowBudgets[architecture.quality]??willowBudgets.Medium).sides,positions=[],uvs=[],indices=[];
 for(const w of architecture.wood){const offset=positions.length/3;let length=0,last=[1,0,0];
 for(let i=0;i<w.points.length;i++){
 const p=w.points[i],axis=norm(minus(w.points[Math.min(i+1,w.points.length-1)],w.points[Math.max(0,i-1)]));
 if(i)length+=Math.hypot(...minus(p,w.points[i-1]));
 let v=minus(last,scale(axis,dot(last,axis)));
 if(Math.hypot(...v)<1e-5){const f=Math.abs(axis[1])<.8?[0,1,0]:[1,0,0];v=minus(f,scale(axis,dot(f,axis)));}
 const a=norm(v),b=norm(cross(axis,a));last=a;
 const t=i/(w.points.length-1),radius=w.r0*(1-t)+w.r1*t;
 for(let j=0;j<=sides;j++){const ang=TAU*j/sides,n=plus(scale(a,Math.cos(ang)),scale(b,Math.sin(ang)));positions.push(...plus(p,scale(n,radius)));uvs.push(j/sides,length);}
 }
 for(let i=0;i<w.points.length-1;i++)for(let j=0;j<sides;j++){const a=offset+i*(sides+1)+j,b=a+1,c=a+sides+1,d=c+1;indices.push(a,b,c,b,d,c);}
 }
 return {positions:new Float32Array(positions),uvs:new Float32Array(uvs),indices:new Uint32Array(indices)};
}
export function buildWillow(T,parent,{barkMaterial,leafMaterial,...options}){
 const a=willowArchitecture(options),wood=willowWoodBuffer(a),leaf=speciesLeafMesh('willow',a.quality==='Low'?'far':'near');
 const geometry=(positions,uv,indices)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(new (positions.length/3<=65536?Uint16Array:Uint32Array)(indices),1));g.computeVertexNormals();g.computeBoundingSphere();return g;};
 const group=new T.Group(),bark=new T.Mesh(geometry(wood.positions,wood.uvs,wood.indices),barkMaterial);
 const foliage=new T.InstancedMesh(geometry(leaf.positions,leaf.uv,leaf.indices),leafMaterial,a.leafSites.length);
 const q=new T.Quaternion(),m=new T.Matrix4(),up=new T.Vector3(0,1,0),pos=new T.Vector3(),dir=new T.Vector3(),s=new T.Vector3(),color=new T.Color();
 for(let i=0;i<a.leafSites.length;i++){const l=a.leafSites[i];pos.set(...l.position);dir.set(...l.direction);q.setFromUnitVectors(up,dir);s.setScalar(l.length/1.35);m.compose(pos,q,s);foliage.setMatrixAt(i,m);color.setRGB(l.tint*.91,l.tint,l.tint*.85);foliage.setColorAt(i,color);}
 foliage.instanceMatrix.needsUpdate=true;foliage.instanceColor.needsUpdate=true;foliage.computeBoundingSphere();bark.castShadow=true;bark.receiveShadow=true;foliage.receiveShadow=true;foliage.castShadow=a.quality==='High';group.add(bark,foliage);parent.add(group);
 const wind=bindSignatureTreeWind(T,group,{height:a.height,kind:'willow'});
 return {group,architecture:a,updateWind(time,strength=1){wind.update(time,strength);},dispose(){wind.dispose();parent.remove(group);bark.geometry.dispose();foliage.geometry.dispose();foliage.dispose?.();}};
}
// Shared bounded wind offset for a later shader integration; not a live wind rig.
export function willowWindOffset(position,time,height=13){const [x,y,z]=position,w=Math.max(0,Math.min(1,y/height));return [.16*w*w*Math.sin(time*1.3+x*.27+z*.19),0,.09*w*w*Math.cos(time*1.1+z*.33)];}
