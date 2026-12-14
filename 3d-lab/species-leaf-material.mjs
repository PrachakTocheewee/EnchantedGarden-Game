import {LEAF_IDS,speciesLeafProfile} from './species-leaves.mjs';
import {reliefNormal,RELIEF_DEPTH} from './material-relief.mjs';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const tau=2*Math.PI;
// Procedural botanical materials in leaf-local UV, not photographic scans.
// Colors deliberately remain near-white so existing species/season instance tints work.
const profiles={
 'red-pine':{mode:'needle',count:5,tint:[.94,1,.90],ridge:.17,vein:.04,base:.66},
 cedar:{mode:'needle',count:7,tint:[.92,1,.91],ridge:.13,vein:.035,base:.72},
 oak:{mode:'pinnate',count:7,slope:.70,tint:[.98,1,.87],ridge:.22,vein:.13,base:.68},
 beech:{mode:'pinnate',count:11,slope:.86,tint:[.97,1,.92],ridge:.17,vein:.13,base:.75},
 maple:{mode:'palmate',count:5,tint:[1,.97,.92],ridge:.20,vein:.16,base:.73},
 willow:{mode:'pinnate',count:17,slope:.43,tint:[.91,1,.93],ridge:.13,vein:.055,base:.77},
 birch:{mode:'pinnate',count:9,slope:.61,tint:[.98,1,.91],ridge:.17,vein:.12,base:.71},
 camellia:{mode:'pinnate',count:8,slope:.69,tint:[.92,1,.91],ridge:.18,vein:.07,base:.79}
};
function bell(d,w){return Math.exp(-Math.pow(d/w,2));}
export function leafSurfaceSample(id,u,v){
 const p=profiles[id];if(!p||!Number.isFinite(u)||!Number.isFinite(v))throw new RangeError('Invalid leaf material or UV');
 u=clamp(u);v=clamp(v);
 const d=Math.abs(u-.5),mid=bell(d,.035),taper=Math.sin(Math.PI*clamp(v,.025,.975));
 const grain=Math.sin(tau*(u*41+v*17))*.5+Math.sin(tau*(u*27-v*43))*.5;
 const fiber=.5+.5*Math.cos(tau*(u*15+.12*Math.sin(v*10)));
 let side=0;
 if(p.mode==='pinnate'){
  const q=(v-p.slope*d)*p.count;
  side=bell(q-Math.round(q),.085)*(1-d*.95)*taper;
 }else if(p.mode==='palmate'){
  // Fan of major veins from the petiole, tapering toward the distal leaf edge.
  for(const slope of [.35,.66,1.05])side=Math.max(side,bell(d-v*slope,.024)*(1-v*.6));
  side=Math.max(side,bell((v-d*.43)*8-Math.round((v-d*.43)*8),.08)*.35*taper);
 }else{
  side=Math.pow(.5+.5*Math.cos(tau*u*p.count),9)*taper;
 }
 const height=clamp(.44+p.ridge*mid+p.vein*side+.045*grain+.045*fiber);
 const brightness=clamp(p.base+.10*v+.10*mid+.09*side+.045*grain-.07*d);
 const roughness=clamp(speciesLeafProfile(id).rough+.12*(1-height)-.08*mid,.35,.98);
 return {height,color:p.tint.map(c=>Math.round(255*clamp(c*brightness))),roughness};
}
export function speciesLeafPixels(id,size=256){
 if(!LEAF_IDS.includes(id)||!Number.isInteger(size)||size<16||size>512)throw new RangeError('Invalid leaf texture');
 const color=new Uint8Array(size*size*4),normal=new Uint8Array(color.length),rough=new Uint8Array(color.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/(size-1),v=y/(size-1),i=(y*size+x)*4,s=leafSurfaceSample(id,u,v);
  color.set([...s.color,255],i);
  normal.set(reliefNormal((a,b)=>leafSurfaceSample(id,a,b).height,u,v,RELIEF_DEPTH.leaf),i);
  const r=Math.round(s.roughness*255);rough.set([r,r,r,255],i);
 }
 return {color,normal,rough,size};
}
