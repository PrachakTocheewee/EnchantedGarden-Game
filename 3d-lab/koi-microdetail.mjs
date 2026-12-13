// Shared koi microdetail maps. UV convention: u along body, v around body;
// fins use u along the ray fan, v from root to edge. Original pigment remains.
// Static data generated once per renderer; no per-frame texture creation.
const clamp=x=>Math.max(0,Math.min(1,x)),fract=x=>x-Math.floor(x);
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function koiScaleRelief(u,v){
 const x=u*36,y=v*18;
 // Overlapping staggered scale rims, with a rounded convex centre.
 let h=0;
 const row=Math.floor(x);
 for(let i=row-1;i<=row+1;i++){
  const dx=x-i-.5,dy=fract(y-(i%2+2)%2*.5)-.5;
  const r=Math.hypot(dx*.90,dy*1.7);
  const dome=.68*Math.max(0,1-r*r)**1.6;
  const rim=.22*Math.exp(-((r-.78)**2)/.009)*smooth((dx+.5)/.8);
  h=Math.max(h,dome+rim);
 }
 // Smooth skin at nose and narrow tail peduncle, avoiding scales across eyes.
 const mask=smooth((u-.08)/.16)*smooth((.98-u)/.14);
 return h*mask;
}
export function koiFinRelief(u,v){
 const ray=.5+.5*Math.cos(u*2*Math.PI*28);
 const split=.5+.5*Math.cos(u*2*Math.PI*56+Math.sin(v*5)*.35);
 return (.65*ray**9+.18*split**7)*smooth(v/.12)*(.65+.35*(1-v));
}
export function koiMicroMaps(kind,{width=256,height=128}={}){
 if(!['skin','fin'].includes(kind)||!Number.isInteger(width)||!Number.isInteger(height)||width<16||height<16||width*height>262144)throw new RangeError('invalid koi detail map');
 const sample=kind==='skin'?koiScaleRelief:koiFinRelief;
 const n=new Uint8Array(width*height*4),r=new Uint8Array(n.length);
 const eps=.0005,strength=kind==='skin'?.0011:.0007;
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const u=(i+.5)/width,v=(j+.5)/height,h=sample(u,v);
  const dx=(sample(clamp(u+eps),v)-sample(clamp(u-eps),v))/(2*eps)*strength;
  const dy=(sample(u,v+eps)-sample(u,v-eps))/(2*eps)*strength;
  const len=Math.hypot(dx,dy,1),k=4*(j*width+i);
  n[k]=Math.round(255*(.5-.5*dx/len));n[k+1]=Math.round(255*(.5-.5*dy/len));n[k+2]=Math.round(255*(.5+.5/len));n[k+3]=255;
  const rough=Math.round(255*clamp((kind==='skin'?.43:.64)-.17*h));
  r[k]=r[k+1]=r[k+2]=rough;r[k+3]=255;
 }
 return {width,height,normal:n,roughness:r};
}
export function createKoiMicroLibrary(T,{width=256,height=128}={}){
 const cache=new Map();
 const tex=(data,kind)=>{
  const t=new T.DataTexture(data,width,height,T.RGBAFormat);
  t.colorSpace=T.NoColorSpace;t.wrapS=T.ClampToEdgeWrapping;
  t.wrapT=kind==='skin'?T.RepeatWrapping:T.ClampToEdgeWrapping;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
 };
 function get(kind){
  if(!cache.has(kind)){const m=koiMicroMaps(kind,{width,height});cache.set(kind,{normalMap:tex(m.normal,kind),roughnessMap:tex(m.roughness,kind)});}
  return cache.get(kind);
 }
 // Caller must verify UV convention and explicitly assign fish body/fin materials.
 // Preserve map, color, vertexColors, opacity, and existing animation callbacks.
 return {get,apply(material,kind){
  const maps=get(kind);
  if(material.normalMap||material.roughnessMap)return false;
  material.normalMap=maps.normalMap;material.roughnessMap=maps.roughnessMap;
  material.normalScale?.set(kind==='skin'?.65:.38,kind==='skin'?.65:.38);
  material.roughness=1;material.needsUpdate=true;return true;
 },dispose(){for(const maps of cache.values())for(const t of Object.values(maps))t.dispose();cache.clear();}};
}
