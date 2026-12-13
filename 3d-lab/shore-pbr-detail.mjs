// Shared procedural shore PBR detail. Candidate textures, not photographic scans.
// Wetness is a continuous parameter, not a separate material per rock.
import {reliefNormal} from './material-relief.mjs';
import {sanctuaryWetSrgb} from './sanctuary-surface-style.mjs';
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
const fract=x=>x-Math.floor(x),smooth=x=>{x=sat(x);return x*x*(3-2*x);};
const mod=(n,m)=>((n%m)+m)%m;
function hash(x,y,seed){return fract(Math.sin(x*127.1+y*311.7+seed*71.31)*43758.5453);}
function noise(u,v,n,seed){
 const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=smooth(fract(x)),b=smooth(fract(y));
 const h=(dx,dy)=>hash(mod(i+dx,n),mod(j+dy,n),seed);
 return mix(mix(h(0,0),h(1,0),a),mix(h(0,1),h(1,1),a),b);
}
function cell(u,v,n,seed){
 const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);let best=Infinity,second=Infinity,id=0;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
 const ix=i+a,iy=j+b,h=hash(mod(ix,n),mod(iy,n),seed),k=hash(mod(ix,n),mod(iy,n),seed+11);
 const d=Math.hypot(ix+.12+.76*h-x,iy+.12+.76*k-y);
 if(d<best){second=best;best=d;id=h;}else if(d<second)second=d;
 }
 return {d:best,edge:second-best,id};
}
const palette=Object.freeze({
 rock:[.39,.41,.38],gravel:[.48,.43,.36],moss:[.22,.32,.12],soil:[.35,.27,.19],sediment:[.51,.45,.34]
});
export const shoreKinds=Object.freeze(Object.keys(palette));
export function shoreSurfaceSample(kind,u,v,seed=37){
 if(!palette[kind]||![u,v,seed].every(Number.isFinite))throw new RangeError('invalid shore sample');
 const coarse=noise(u,v,5,seed),medium=noise(u,v,19,seed+1),fine=noise(u,v,61,seed+2);
 let height,variation;
 if(kind==='rock'){
 const c=cell(u,v,5,seed);const fissure=1-smooth(c.edge/.09);
 height=.44+.25*coarse+.12*medium+.045*fine-.22*fissure;variation=.70+.27*coarse+.13*medium-.17*fissure;
 }else if(kind==='gravel'){
 const c=cell(u,v,17,seed),pebble=smooth((.65-c.d)/.26)*smooth(c.edge/.13);
 height=.25+.47*pebble+.08*fine;variation=.62+.28*pebble+.18*c.id+.07*fine;
 }else if(kind==='moss'){
 const c=cell(u,v,32,seed),tuft=smooth((.65-c.d)/.35);
 height=.31+.29*tuft+.19*medium+.09*fine;variation=.65+.19*tuft+.24*coarse;
 }else if(kind==='soil'){
 height=.35+.22*coarse+.15*medium+.10*fine;variation=.68+.23*coarse+.12*fine;
 }else{
 const ripple=.5+.5*Math.sin(2*Math.PI*(v*9+.28*Math.sin(u*2*Math.PI*3)));
 height=.46+.10*ripple+.11*medium+.045*fine;variation=.78+.13*medium+.06*ripple;
 }
 return {height:sat(height),color:palette[kind].map(c=>sat(c*variation)),roughness:sat((kind==='moss'?.91:kind==='rock'?.79:.86)+.09*(1-height)),ao:sat(.65+.35*height)};
}
export function applyWetness(sample,wetness,kind='rock'){
 const w=sat(wetness);return {...sample,color:sanctuaryWetSrgb(sample.color,kind,w),roughness:mix(sample.roughness,.32,w),clearcoat:.18*w};
}
export function shorePbrPixels(kind,{size=128,seed=37}={}){
 if(!Number.isInteger(size)||size<16||size>512)throw new RangeError('invalid texture resolution');
 const color=new Uint8Array(size*size*4),normal=new Uint8Array(color.length),rough=new Uint8Array(color.length),ao=new Uint8Array(color.length);
 const relief={rock:.025,gravel:.012,moss:.007,soil:.008,sediment:.004}[kind];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const u=(x+.5)/size,v=(y+.5)/size,i=4*(y*size+x),s=shoreSurfaceSample(kind,u,v,seed);
 color.set([...s.color.map(c=>Math.round(c*255)),255],i);
 normal.set(reliefNormal((a,b)=>shoreSurfaceSample(kind,a,b,seed).height,u,v,relief,true),i);
 const r=Math.round(s.roughness*255),o=Math.round(s.ao*255);rough.set([r,r,r,255],i);ao.set([o,o,o,255],i);
 }
 return {size,color,normal,rough,ao};
}
// Texture cache keyed by renderer namespace + asset settings; owned by caller.
// Wetness should be blended in the terrain shader, not baked into extra maps.
export function createShoreTextureLibrary(T,{size=128,seed=37}={}){
 const cache=new Map();
 const tex=(data,srgb)=>{const t=new T.DataTexture(data,size,size,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;};
 return {get(kind){if(cache.has(kind))return cache.get(kind);const p=shorePbrPixels(kind,{size,seed});const maps={map:tex(p.color,true),normalMap:tex(p.normal,false),roughnessMap:tex(p.rough,false),aoMap:tex(p.ao,false)};cache.set(kind,maps);return maps;},dispose(){for(const maps of cache.values())for(const t of Object.values(maps))t.dispose();cache.clear();}};
}
