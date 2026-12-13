// Signature cherry pair: static geometry, batched five-petal blossoms.
// Candidate asset, not a replacement for the original gate scene until QA.
import {valley,terrainHeight} from './valley-600-layout.mjs';
import {willowWoodBuffer} from './willow-architecture.mjs';
import {bindSignatureTreeWind} from './signature-tree-wind.mjs';
const TAU=2*Math.PI;
const add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k);
const blend=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const bez=(a,b,c,d,t)=>blend(blend(blend(a,b,t),blend(b,c,t),t),blend(blend(b,c,t),blend(c,d,t),t),t);
const sample=(a,b,c,d,n)=>Array.from({length:n+1},(_,i)=>bez(a,b,c,d,i/n));
const rng=seed=>{let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const sakuraBudgets=Object.freeze({Low:6,Medium:12,High:24});
export function sakuraArchitecture({seed=41,height=15,quality='High',lean=1}={}){
 if(!Number.isFinite(height)||height<6||height>25||![-1,1].includes(lean))throw new RangeError('invalid cherry dimensions');
 const r=rng(seed),h=height/15,wood=[],flowers=[],count=sakuraBudgets[quality]??12;
 const push=(kind,points,r0,r1)=>wood.push({kind,points:points.map(p=>mul(p,h)),r0:r0*h,r1:r1*h});
 const trunk=sample([0,0,0],[lean*.8,3,0],[-lean*1.1,7,.6],[lean*.9,12,.25],15);
 push('trunk',trunk,.82,.075);
 for(let i=0;i<6;i++){const a=i*TAU/6+r()*.3,len=1.3+r()*1.8,dx=Math.cos(a),dz=Math.sin(a);
 push('root',sample([0,.7,0],[dx*.7,.4,dz*.7],[dx*len*.7,.08,dz*len*.7],[dx*len,-.15,dz*len],6),.25,.035);}
 for(let b=0;b<8;b++){
 const a=b*2.399963+r()*.5,dx=Math.cos(a),dz=Math.sin(a),start=trunk[5+b%8],reach=4.2+r()*3.3,top=10.4+r()*3.8;
 const limb=sample(start,add(start,[dx*1.7,2.2,dz*1.7]),[dx*reach*.72,top-.8,dz*reach*.72],[dx*reach,top,dz*reach],12);
 push('limb',limb,.25+r()*.10,.034);
 for(let j=0;j<7;j++){
 const at=limb[4+j],angle=a+(j%2?1:-1)*(.48+r()*.85),x=Math.cos(angle),z=Math.sin(angle),length=1.4+r()*1.7;
 const branch=sample(at,add(at,[x*.5,.7,z*.5]),add(at,[x*length*.72,1.1,z*length*.72]),add(at,[x*length,1.1+r()*.65,z*length]),8);
 push('branchlet',branch,.055,.009);
 for(let k=0;k<4;k++){
 const rr=rng(seed+10007*b+571*j+31*k),start=branch[3+k],a2=angle+(k%2?1:-1)*(.4+rr()),ex=Math.cos(a2),ez=Math.sin(a2),l=.45+rr()*.75;
 const twig=sample(start,add(start,[ex*l*.3,.15,ez*l*.3]),add(start,[ex*l*.7,.4,ez*l*.7]),add(start,[ex*l,.35+rr()*.35,ez*l]),5);
 push('twig',twig,.013,.003);
 for(let n=0;n<count;n++){
 const f=rng(seed+100003*b+1601*j+173*k+19*n),t=.18+.8*((n*.61803398875+.17)%1),u=t*5,i=Math.floor(u),p=blend(twig[i],twig[i+1],u-i),ang=n*2.399963+f()*.6;
 // Alternate compact spur clusters with gaps and individual flowers.
 const cluster=n%3,radial=.027+f()*(cluster===0?.16:.09),offset=[Math.cos(ang)*radial,(f()-.4)*.12,Math.sin(ang)*radial];
 const maturity=f(),radius=(.016+f()*.014)*(maturity<.12?.58:1);
 flowers.push({position:mul(add(p,offset),h),radius,azimuth:ang,tilt:.18+f()*2.25,tint:.84+f()*.16,phase:f()*TAU,maturity});
 }
 }
 }
 }
 return {seed,height,quality,wood,flowers};
}
// Five rounded petals with shallow notches and a raised warm centre.
// Geometry is local: unit flower radius, Y is the face normal.
export function sakuraBlossomGeometry(lod='near'){
 const positions=[],colors=[],indices=[],rows=lod==='far'?3:5,steps=lod==='far'?4:8;
 const vertex=(p,c)=>{positions.push(...p);colors.push(...c);return positions.length/3-1;};
 const face=(a,b,c)=>{ // Consistent outward (+Y) winding.
  const x=positions[3*b]-positions[3*a],z=positions[3*b+2]-positions[3*a+2],u=positions[3*c]-positions[3*a],v=positions[3*c+2]-positions[3*a+2];
  if(z*u-x*v<0)indices.push(a,c,b);else indices.push(a,b,c);
 };
 for(let petal=0;petal<5;petal++){
  const angle=petal*TAU/5,dx=Math.cos(angle),dz=Math.sin(angle),sx=-dz,sz=dx;
  const root=vertex([dx*.045,.025,dz*.045],[.88,.34,.49]),rings=[];
  for(let i=1;i<=rows;i++){
   const t=i/rows,ring=[];
   for(let j=0;j<=steps;j++){
    const u=2*j/steps-1,span=Math.sin(Math.PI*t*.83)**.65;
    const r=.045+.94*t-(.075*Math.exp(-((u/.24)**2))+.16*u*u)*t**4;
    const w=.36*span*u,cupping=.035+.15*t*t+.14*u*u*t;
    const vein=Math.exp(-Math.abs(u)*14)*Math.sin(Math.PI*t);
    ring.push(vertex([dx*r+sx*w,cupping,dz*r+sz*w],[1-.05*(1-t),.47+.43*t-.08*vein,.60+.34*t-.04*vein]));
   }
   rings.push(ring);
  }
  for(let j=0;j<steps;j++)face(root,rings[0][j],rings[0][j+1]);
  for(let i=1;i<rows;i++)for(let j=0;j<steps;j++){
   const a=rings[i-1][j],b=rings[i-1][j+1],c=rings[i][j],d=rings[i][j+1];face(a,b,c);face(b,d,c);
  }
 }
 // Raised central nectary with golden anther dots, in the same geometry batch.
 const center=vertex([0,.13,0],[.99,.73,.37]),rim=[];
 for(let i=0;i<10;i++){const a=i*TAU/10;rim.push(vertex([.11*Math.cos(a),.085,.11*Math.sin(a)],[.94,.56,.29]));}
 for(let i=0;i<10;i++)face(center,rim[i],rim[(i+1)%10]);
 return {positions:new Float32Array(positions),colors:new Float32Array(colors),indices:new Uint16Array(indices)};
}
// Economical blossom silhouette for the distant canopy: 40 triangles.
export function sakuraCanopyBlossom(){
 const p=[],c=[],idx=[];
 const add=(x,y,z,r,g,b)=>{p.push(x,y,z);c.push(r,g,b);return p.length/3-1;};
 for(let k=0;k<5;k++){
  const a=k*TAU/5,dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx;
  const root=add(dx*.06,.02,dz*.06,1,.43,.58);
  const middle=add(dx*.56,.07,dz*.56,1,.78,.85);
  const ring=[[-.35,.54],[-.28,.84],[-.10,.99],[0,.90],[.10,.99],[.28,.84],[.35,.54]].map(([w,r])=>add(dx*r+sx*w,.10+.15*Math.abs(w),dz*r+sz*w,1,.90,.94));
  const face=(a,b,d)=>{const x=p[b*3]-p[a*3],z=p[b*3+2]-p[a*3+2],u=p[d*3]-p[a*3],v=p[d*3+2]-p[a*3+2];if(z*u-x*v<0)idx.push(a,d,b);else idx.push(a,b,d);};
  face(root,ring[0],middle);for(let j=0;j<6;j++)face(middle,ring[j],ring[j+1]);face(root,middle,ring[6]);
 }
 return {positions:new Float32Array(p),colors:new Float32Array(c),indices:new Uint16Array(idx)};
}
// Preserve every flower position. Lowest branches receive the detailed
// mesh first; static selection avoids per-frame rebuilding of batches.
export function partitionSakuraFlowers(flowers,{detailBudget=160}={}){
 if(!Number.isInteger(detailBudget)||detailBudget<0)throw new RangeError('invalid detail budget');
 const ordered=flowers.map((f,i)=>({f,i})).sort((a,b)=>a.f.position[1]-b.f.position[1]||a.i-b.i);
 const chosen=new Set(ordered.slice(0,detailBudget).map(x=>x.i));
 const near=[],canopy=[];for(let i=0;i<flowers.length;i++)(chosen.has(i)?near:canopy).push(flowers[i]);
 return {near,canopy};
}

// Cherry bark: horizontal lenticels and subtle fine vertical fissures.
// Procedural base-color and roughness sample, UV u around trunk, v in metres.
export function cherryBarkSample(u,v){
 const a=TAU*u,grain=.5+.5*Math.sin(a*17+v*.7+.6*Math.sin(v*2.1));
 const lenticel=Math.pow(.5+.5*Math.cos(v*TAU*3.2+.7*Math.sin(a*5)),22)*Math.pow(.5+.5*Math.cos(a*11+v*1.1),4);
 const fissure=Math.pow(.5+.5*Math.cos(a*29+Math.sin(v*.9)),18);
 const shade=clamp(.8+.12*grain-.24*lenticel-.13*fissure,.35,1);
 return {color:[.43*shade,.32*shade,.28*shade],roughness:clamp(.72+.13*fissure-.12*lenticel,0,1),height:.5-.14*lenticel-.08*fissure};
}
export function signatureSakuraPair(layout=valley,quality='High'){
 return layout.sakura.map((p,i)=>({position:[p.x,terrainHeight(p.x,p.z,layout),p.z],architecture:sakuraArchitecture({seed:p.seed,height:i?14:16,lean:i?1:-1,quality})}));
}
export function buildSignatureSakura(T,parent,{layout=valley,quality='High',barkMaterial,blossomMaterial}){
 const pair=signatureSakuraPair(layout,quality),group=new T.Group(),geometries=[],winds=[];
 const makeGeometry=(p,index,attrs)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(new T.BufferAttribute(index,1));for(const [key,arr,size] of attrs)g.setAttribute(key,new T.BufferAttribute(arr,size));g.computeVertexNormals();g.computeBoundingSphere();geometries.push(g);return g;};
 const flower=sakuraBlossomGeometry('near'),simple=sakuraCanopyBlossom();
 const fg=makeGeometry(flower.positions,flower.indices,[['color',flower.colors,3]]),cg=makeGeometry(simple.positions,simple.indices,[['color',simple.colors,3]]);
 const q=new T.Quaternion(),e=new T.Euler(),s=new T.Vector3(),p=new T.Vector3(),m=new T.Matrix4(),color=new T.Color();
 for(const tree of pair){
 const a=tree.architecture,root=new T.Group(),w=willowWoodBuffer(a),wg=makeGeometry(w.positions,new (w.positions.length/3<=65536?Uint16Array:Uint32Array)(w.indices),[['uv',w.uvs,2]]);
 root.position.set(...tree.position);const wood=new T.Mesh(wg,barkMaterial);wood.castShadow=true;wood.receiveShadow=true;root.add(wood);
 const {near,canopy}=partitionSakuraFlowers(a.flowers,{detailBudget:quality==='High'?160:quality==='Medium'?48:0});
 const batch=(geometry,sites)=>{
  if(!sites.length)return;
  const mesh=new T.InstancedMesh(geometry,blossomMaterial,sites.length);
  for(let i=0;i<sites.length;i++){const f=sites[i];p.set(...f.position);e.set(f.tilt,f.azimuth,0,'YXZ');q.setFromEuler(e);s.setScalar(f.radius);m.compose(p,q,s);mesh.setMatrixAt(i,m);color.setRGB(f.tint,f.tint*(.88+.12*f.maturity),f.tint*(.91+.09*f.maturity));mesh.setColorAt(i,color);}
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);
 };
 batch(fg,near);batch(cg,canopy);group.add(root);winds.push(bindSignatureTreeWind(T,root,{height:a.height,kind:'sakura'}));
 }
 parent.add(group);
 return {group,pair,updateWind(time,strength=1){for(const wind of winds)wind.update(time,strength);},dispose(){for(const wind of winds)wind.dispose();group.traverse(o=>{if(o.isInstancedMesh)o.dispose?.();});parent.remove(group);for(const g of geometries)g.dispose();}};
}
