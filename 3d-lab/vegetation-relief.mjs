import {reliefNormal,RELIEF_DEPTH} from './material-relief.mjs';
// Deterministic procedural material study. Not a photo scan.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const fract=x=>x-Math.floor(x);
const hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453123);
function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=fract(x),v=fract(y),s=u*u*(3-2*u),t=v*v*(3-2*v);return (hash(a,b)*(1-s)+hash(a+1,b)*s)*(1-t)+(hash(a,b+1)*(1-s)+hash(a+1,b+1)*s)*t;}
export function reliefAt(kind,u,v){
 const d=Math.abs(u-.5),n=noise(u*47,v*51),macro=noise(u*7,v*9);
 const rib=Math.exp(-Math.pow(d*26,2));
 const fiber=Math.pow(.5+.5*Math.cos((u*17+.17*noise(u*6,v*3))*Math.PI*2),7);
 if(kind==='grass')return clamp(.37+.22*rib+.14*fiber+.12*macro+.06*n);
 if(kind==='petal')return clamp(.42+.19*rib+.13*fiber*(1-.6*v)+.13*macro+.04*n);
 if(kind==='bark'){
  const f=u*24+noise(u*8,v*4)*1.7+noise(u*3,v*13)*.5;
  const fissure=Math.pow(.5+.5*Math.cos(f*Math.PI*2),12);
  return clamp(.47+.25*macro+.12*n-.35*fissure+.09*noise(u*65,v*12));
 }
 const side=Math.pow(.5+.5*Math.cos((v-d*.85+noise(u*9,v*7)*.024)*Math.PI*15),15);
 return clamp(.42+.23*rib+.18*side*(1-.65*d)+.09*macro+.045*n);
}
export function vegetationPixels(kind,size=256){
 if(!['grass','petal','bark','leaf'].includes(kind)||!Number.isInteger(size)||size<16||size>512)throw new RangeError('Invalid vegetation texture');
 const color=new Uint8Array(size*size*4),normal=new Uint8Array(color.length),rough=new Uint8Array(color.length);const e=1/(size-1);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*e,v=y*e,h=reliefAt(kind,u,v),m=noise(u*10,v*12),k=(y*size+x)*4;
  const t=kind==='grass'?clamp(.61+.31*v+.13*h+.05*m):kind==='petal'?clamp(.78+.16*v+.10*h):clamp(.71+.22*h+.10*m);
  const rgb=kind==='bark'?[105*t,83*t,62*t]:kind==='grass'?[232*t,255*t,211*t]:kind==='petal'?[255*t,247*t,250*t]:[239*t,255*t,225*t];
  color.set([...rgb.map(Math.round),255],k);
  normal.set(reliefNormal((a,b)=>reliefAt(kind,a,b),u,v,RELIEF_DEPTH[kind]),k);
  const r=Math.round(255*clamp((kind==='bark'?.81:kind==='petal'?.62:.63)+.20*(1-h)));rough.set([r,r,r,255],k);
 }
 return {color,normal,rough,size};
}
