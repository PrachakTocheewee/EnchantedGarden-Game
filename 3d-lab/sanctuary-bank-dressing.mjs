// Sanctuary bank dressing: clustered, depth-aware placement in metres.
// Independent candidate, not yet integrated into the V36 renderer.
import {valley,terrainHeight,pondRadius} from './valley-600-layout.mjs';
import {shoreMaterial} from './shore-material-blend.mjs';
import {sanctuarySurfaceTint} from './sanctuary-surface-style.mjs';
import {inDragonClearance} from './central-pond-geometry.mjs';
const TAU=Math.PI*2;
const random=seed=>{let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
const sat=x=>Math.max(0,Math.min(1,x));
const dist=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=sat(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);};
export const shoreBudgets=Object.freeze({Low:3,Medium:7,High:12});
const species={
 rock:{min:.25,max:1.8,spacing:.75},moss:{min:.12,max:.55,spacing:.18},
 fern:{min:.28,max:.80,spacing:.42},sedge:{min:.20,max:.65,spacing:.32},
 root:{min:.45,max:1.3,spacing:.70},gravel:{min:.06,max:.24,spacing:.10}
};
export function bankSiteAllowed(x,z,{layout=valley,paths=[],treeAnchors=[],clearance=.7}={}){
 if(inDragonClearance(x,z,layout)||pondRadius(x,z,layout)<.985)return false;
 if(layout.routes.some(r=>r.points.slice(1).some((b,i)=>dist(x,z,r.points[i],b)<r.width*.5+clearance)))return false;
 if(paths.some(p=>p.points.slice(1).some((b,i)=>dist(x,z,p.points[i],b)<(p.width??3)*.5+clearance)))return false;
 if(treeAnchors.some(p=>Math.hypot(x-p.x,z-p.z)<(p.radius??1.5)+clearance))return false;
 return true;
}
export function sanctuaryBankSites({layout=valley,seed=261213,quality='High',paths=[],treeAnchors=layout.sakura,clusters=112}={}){
 if(!Number.isInteger(clusters)||clusters<1||clusters>512)throw new RangeError('invalid cluster count');
 const p=layout.pond,out=[],budget=shoreBudgets[quality]??7,r=random(seed),grid=new Map(),cell=2;
 const near=(x,z,min)=>{const a=Math.floor(x/cell),b=Math.floor(z/cell);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const q of grid.get((a+i)+','+(b+j))??[])if(Math.hypot(x-q.x,z-q.z)<Math.max(min,q.spacing))return true;return false;};
 for(let k=0;k<clusters;k++){
 const a=(k+r())/clusters*TAU,dx=Math.cos(a),dz=Math.sin(a),baseX=p.x+p.rx*dx,baseZ=p.z+p.rz*dz;
 const nx=dx/p.rx,nz=dz/p.rz,m=Math.hypot(nx,nz),normal=[nx/m,nz/m],tangent=[-normal[1],normal[0]];
 const rr=random(seed+k*7919),offset=.15+rr()*5.2,center=[baseX+normal[0]*offset,baseZ+normal[1]*offset];
 // Deterministic independent cluster seeds, so quality changes do not reshuffle candidates.
 for(let j=0;j<12;j++){
 const q=random(seed+k*104729+j*65537),theta=q()*TAU,rad=Math.sqrt(q())*(1.2+2.6*rr());
 const x=center[0]+normal[0]*rad*Math.cos(theta)+tangent[0]*rad*Math.sin(theta),z=center[1]+normal[1]*rad*Math.cos(theta)+tangent[1]*rad*Math.sin(theta);
 const mat=shoreMaterial(x,z,layout),wet=mat.wetness,d=mat.distance;
 if(d<-.35||d>8.5||!bankSiteAllowed(x,z,{layout,paths,treeAnchors}))continue;
 const pick=q(),kind=d<.9?(pick<.32?'rock':pick<.65?'gravel':'sedge'):d<3.1?(pick<.25?'rock':pick<.48?'moss':pick<.76?'fern':'sedge'):(pick<.17?'rock':pick<.47?'fern':pick<.64?'moss':'root');
 const s=species[kind],size=s.min+(s.max-s.min)*q()**1.7,spacing=s.spacing*(.65+size*.6);
 // Root-shaped debris only at the dry margin, not floating above water.
 if(kind==='root'&&wet>.45)continue;
 if(j>=budget||near(x,z,spacing))continue;
 const y=terrainHeight(x,z,layout),site={id:'bank-'+k+'-'+j,kind,x,y,z,size,spacing,yaw:q()*TAU,wetness:wet,tint:.78+.22*q()};
 if(!Number.isFinite(y))continue;
 out.push(site);const key=Math.floor(x/cell)+','+Math.floor(z/cell);if(!grid.has(key))grid.set(key,[]);grid.get(key).push(site);
 }
 }
 return out;
}
// One batch per supplied mesh variant. The caller owns assets and materials,
// including licensed PBR rock/bark maps. Avoid constructing an object per plant.
export function buildBankInstances(T,parent,{assets,layout=valley,quality='High',...options}){
 const sites=sanctuaryBankSites({layout,quality,...options}),batches=[],groups=new Map(),missing=new Set();
 for(const s of sites){const variants=assets[s.kind];if(!variants?.length){missing.add(s.kind);continue;}const variant=variants[Math.floor(s.tint*997)%variants.length];if(!groups.has(variant))groups.set(variant,[]);groups.get(variant).push(s);}
 const mat=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3(),quat=new T.Quaternion(),axis=new T.Vector3(0,1,0),color=new T.Color();
 for(const [asset,items] of groups){
 const mesh=new T.InstancedMesh(asset.geometry,asset.material,items.length);
 for(let i=0;i<items.length;i++){const s=items[i];pos.set(s.x,s.y,s.z);scale.setScalar(s.size);quat.setFromAxisAngle(axis,s.yaw);mat.compose(pos,quat,scale);mesh.setMatrixAt(i,mat);color.setRGB(...sanctuarySurfaceTint(s.kind,s.wetness,s.tint));mesh.setColorAt(i,color);}
 mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.castShadow=asset.castShadow===true&&quality==='High';parent.add(mesh);batches.push(mesh);
 }
 return {sites,batches,missing:[...missing],dispose(){for(const m of batches){parent.remove(m);m.dispose?.();}}};
}
