// Authored procedural microdetail, not photographic scans or AI imagery.
// Compatible with existing betta body / fin UVs and Three.js MeshPhysicalMaterial.
import {bettaAnatomy,deformBetta,smoothBettaSeam} from './betta-anatomy.mjs';
const sat=x=>Math.max(0,Math.min(1,x));
const rgb=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const smooth=x=>{x=sat(x);return x*x*(3-2*x);};
const TAU2=2*Math.PI;
export function fishSkinSample(profile,u,v){
 const base=rgb(profile.body),accent=rgb(profile.fin),a=v*TAU2;
 // Staggered overlapping scale rows, suppressed on the head and tail stem.
 const row=Math.floor(u*36),f=u*36-row,g=((v*20+(row%2)*.5)%1+1)%1;
 const arc=Math.sqrt(Math.max(0,1-(2*g-1)**2));
 const seam=1-smooth(Math.abs(f-(.72-.30*arc))/.12);
 const mask=smooth((u-.15)/.14)*(1-smooth((u-.82)/.14));
 const belly=(1-Math.cos(a))*.5;
 const marbling=profile.form==='marble'?smooth((Math.sin(u*27+3*Math.sin(a))+Math.cos(a*3-u*15)+.15)/.65)*.72:0;
 const c=mix(base,accent,marbling),light=1-.14*belly-.12*mask*seam+.035*mask*arc;
 return {color:c.map(x=>sat(x*light+.035*belly)),height:sat(.5+mask*(.19*arc-.22*seam)),roughness:.36+.18*belly+.08*mask*seam};
}
export function fishFinSample(profile,u,v){
 const base=rgb(profile.fin),root=rgb(profile.body);
 const rays=profile.form==='crowntail'?24:32;
 const ray=Math.pow(.5+.5*Math.cos(u*TAU2*rays+v*.65*Math.sin(u*TAU2)),11);
 const c=mix(root,base,smooth(v*2.7)),tip=smooth((v-.65)/.35);
 return {color:c.map(x=>sat(x*(.88+.15*ray)+.035*tip)),alpha:sat(.97-.40*tip-.13*v+.13*ray),height:.48+.22*ray,roughness:.48+.12*tip};
}
export function fishTexturePixels(profile,kind,size=128){
 if(!['skin','fin'].includes(kind)||!Number.isInteger(size)||size<16||size>512)throw new RangeError('invalid texture options');
 const color=new Uint8Array(size*size*4),bump=new Uint8Array(color.length),rough=new Uint8Array(color.length);
 const sample=kind==='skin'?fishSkinSample:fishFinSample;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const i=(y*size+x)*4,s=sample(profile,x/(size-1),y/(size-1)),a=Math.round((s.alpha??1)*255);
 color.set([...s.color.map(c=>Math.round(c*255)),a],i);
 const h=Math.round(s.height*255),r=Math.round(s.roughness*255);
 bump.set([h,h,h,255],i);rough.set([r,r,r,255],i);
 }
 return {color,bump,rough,size};
}
export function createBettaMaterials(T,profile,size=128){
 const textures=[];
 const texture=(pixels,kind,isColor)=>{const t=new T.DataTexture(pixels,size,size,T.RGBAFormat);t.colorSpace=isColor?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=T.ClampToEdgeWrapping;t.wrapT=kind==='skin'?T.RepeatWrapping:T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;textures.push(t);return t;};
 const maps=kind=>{const a=fishTexturePixels(profile,kind,size);return {map:texture(a.color,kind,true),bumpMap:texture(a.bump,kind,false),roughnessMap:texture(a.rough,kind,false)};};
 const body=new T.MeshPhysicalMaterial({...maps('skin'),color:0xffffff,roughness:1,metalness:.06,iridescence:profile.form==='marble'?.20:profile.form==='plakat'?.36:.28,iridescenceIOR:1.3,iridescenceThicknessRange:[110,280],clearcoat:.18,clearcoatRoughness:.37,bumpScale:profile.bodyLength*.002});
 // Alpha in the colour map shows thinner membrane between fin rays.
 const fin=new T.MeshPhysicalMaterial({...maps('fin'),color:0xffffff,roughness:1,metalness:0,side:T.DoubleSide,transparent:true,depthWrite:false,alphaTest:.08,forceSinglePass:true,bumpScale:profile.bodyLength*.0008});
 return {body,fin,dispose(){body.dispose();fin.dispose();for(const t of textures)t.dispose();}};
}
function meshGeometry(T,data){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(data.positions.slice(),3).setUsage(T.DynamicDrawUsage));
 g.setAttribute('uv',new T.BufferAttribute(data.uvs,2));g.setIndex(new T.BufferAttribute(data.indices,1));g.computeVertexNormals();smoothBettaSeam(g.attributes.normal.array,data.seam);g.computeBoundingSphere();g.boundingSphere.radius*=1.5;
 return g;
}
export function createBettaModel(T,profile,{textureSize=128}={}){
 const a=bettaAnatomy(profile),materials=createBettaMaterials(T,profile,textureSize),group=new T.Group(),animated=[],eyes=[];
 group.name=profile.id;
 const add=(data,fin,kind='')=>{const mesh=new T.Mesh(meshGeometry(T,data),fin?materials.fin:materials.body);mesh.castShadow=!fin;mesh.receiveShadow=true;group.add(mesh);animated.push({mesh,data,options:{fin,kind,phase:0,activity:1,out:mesh.geometry.attributes.position.array}});};
 add(a.body,false);for(const [kind,f] of Object.entries(a.fins))add(f,true,kind);
 const eyeMaterial=new T.MeshPhysicalMaterial({color:0x16191d,roughness:.2,clearcoat:.8});
 for(const e of a.eyes){const m=new T.Mesh(new T.SphereGeometry(e.radius,12,8),eyeMaterial);m.position.set(...e.position);group.add(m);eyes.push({mesh:m,data:{positions:e.position,uvs:[0,0]},options:{out:new Float32Array(3),phase:0,activity:1}});}
 return {group,update(time,phase=0,activity=1){
 for(const {mesh,data,options} of animated){options.phase=phase;options.activity=activity;deformBetta(data,profile,time,options);mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.computeVertexNormals();smoothBettaSeam(mesh.geometry.attributes.normal.array,data.seam);}
 for(const e of eyes){e.options.phase=phase;e.options.activity=activity;const p=deformBetta(e.data,profile,time,e.options);e.mesh.position.set(p[0],p[1],p[2]);}
 },dispose(){for(const e of [...animated,...eyes])e.mesh.geometry.dispose();eyeMaterial.dispose();materials.dispose();group.removeFromParent();}};
}
