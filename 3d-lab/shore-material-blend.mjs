// Reusable sanctuary shore material blend in world metres.
// Weights are for existing licensed PBR maps, not new texture images.
import {valley,pondDepth,pondRadius,terrainHeight} from './valley-600-layout.mjs';
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=sat(x);return x*x*(3-2*x);};
export function shoreDistance(x,z,layout=valley){
 const p=layout.pond,dx=x-p.x,dz=z-p.z,r=pondRadius(x,z,layout);
 if(r<1e-9)return -Math.min(p.rx,p.rz);
 const gx=dx/(p.rx*p.rx*r),gz=dz/(p.rz*p.rz*r);
 return (r-1)/Math.hypot(gx,gz);
}
export function shoreMaterial(x,z,layout=valley){
 const d=shoreDistance(x,z,layout),depth=pondDepth(x,z,layout);
 const variation=.5+.25*Math.sin(x*.21+z*.11)+.25*Math.cos(x*.13-z*.27);
 const wetness=1-ease((d+.05)/2.2);
 const slope=Math.hypot((terrainHeight(x+.5,z,layout)-terrainHeight(x-.5,z,layout)),(terrainHeight(x,z+.5,layout)-terrainHeight(x,z-.5,layout)));
 const stone=ease((slope-.12)/.75);
 const submerged=ease(depth/1.4);
 const moss=(1-submerged)*ease((d+.5)/1.2)*(1-ease((d-1)/5.5))*(.25+.45*variation);
 const gravel=(1-ease((d-1.2)/4.5))*(1-stone)*(.55+.30*variation);
 const rock=stone*(.7+.3*variation);
 const soil=ease((d-.25)/4.5)*(1-stone)*(.7+.2*variation);
 const sediment=submerged*(1-.6*stone)*(.8+.2*variation);
 const weights={gravel,rock,moss,soil,sediment},sum=Object.values(weights).reduce((a,b)=>a+b,0);
 for(const k of Object.keys(weights))weights[k]/=sum||1;
 return {distance:d,depth,wetness,roughness:.38+.45*(1-wetness),weights,uv:[x/2,-z/2]};
}
// Sample in actual world coordinates: no visible seam across adjacent tiles.
// RGBA packing: gravel, rock, moss, soil; sediment is residual.
export function shoreBlendTile({x0,z0,size=32,resolution=65,layout=valley}){
 if(![x0,z0,size].every(Number.isFinite)||size<=0||!Number.isInteger(resolution)||resolution<2||resolution>1025)throw new RangeError('invalid shore tile');
 const blend=new Float32Array(resolution*resolution*4),wet=new Float32Array(resolution*resolution);
 for(let z=0;z<resolution;z++)for(let x=0;x<resolution;x++){
 const i=z*resolution+x,s=shoreMaterial(x0+size*x/(resolution-1),z0+size*z/(resolution-1),layout);
 blend.set([s.weights.gravel,s.weights.rock,s.weights.moss,s.weights.soil],4*i);wet[i]=s.wetness;
 }
 return {blend,wet,resolution,size,x0,z0};
}
