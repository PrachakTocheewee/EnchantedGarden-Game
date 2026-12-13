// Approved 600 m valley blockout, 2026-12-12. Units: metres; +z south.
// Independent geometry contract, not a renderer or a fluid simulation.
export const valleyScale=Object.freeze({playableSize:600,outerBuffer:700,pondWidth:220,pondLength:160,pondMaxDepth:6,gateWidth:52,gateHeight:35,fallsWidth:48,fallsHeight:24,mountainRelief:220});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const point=(x,z,y)=>Object.freeze({x,z,y});
const route=(id,width,points)=>Object.freeze({id,width,points:Object.freeze(points)});
export function createValleyLayout(scale=valleyScale){
 const s=scale.playableSize,b=s/2,extent=b+scale.outerBuffer,rx=scale.pondWidth/2,rz=scale.pondLength/2,h=scale.fallsHeight;
 const pond=Object.freeze({x:0,z:26,rx,rz,level:0,maxDepth:scale.pondMaxDepth});
 const gateZ=pond.z-rz-19,join=point(0,gateZ-60,h+9),crest=point(0,gateZ,h),foot=point(0,pond.z-rz+9,0);
 const tributaries=Object.freeze([
 route('headwater-a',12,[point(-.27*s,-.37*s,h+52),point(-.24*s,-.30*s,h+41),point(-.15*s,-.25*s,h+27),point(-32,join.z-13,h+13),join]),
 route('headwater-b',10,[point(.25*s,-.38*s,h+44),point(.21*s,-.31*s,h+34),point(.14*s,-.25*s,h+23),point(30,join.z-16,h+13),join]),
 route('forest-stream',7,[point(-.44*s,-.19*s,h+25),point(-.37*s,-.16*s,h+22),point(-.25*s,-.17*s,h+18),point(-60,join.z+4,h+12),join])]);
 const confluence=route('confluence',scale.fallsWidth,[join,point(0,gateZ-25,h+4),crest]);
 const waterfall=route('dragon-gate-falls',scale.fallsWidth,[crest,point(0,gateZ+10,h*.42),foot]);
 // Begin at the actual ellipse shoreline, not in the middle of the pond.
 const a=Math.PI/4;
 const outlet=route('outlet',12,[point(rx*Math.cos(a),pond.z+rz*Math.sin(a),0),point(rx+12,pond.z+rz+17,-.6),point(.23*s,.32*s,-1.5),point(.22*s,.40*s,-2.4),point(.47*s,b,-3),point(b+scale.outerBuffer*.55,b+scale.outerBuffer*.65,-8)]);
 const gate=Object.freeze({x:0,z:gateZ,y:h,width:scale.gateWidth,height:scale.gateHeight});
 const sakura=Object.freeze([-1,1].map((sign,i)=>Object.freeze({x:sign*(scale.gateWidth/2+12),z:gateZ+4,seed:i?82:41})));
 const zones=Object.freeze([['pine-forest',-.38,-.28],['sakura-garden',-.26,-.10],['hidden-flower-garden',.29,-.12],['viewpoint',.39,-.29],['secret-garden',-.32,.10],['lavender-meadow',.31,.16],['firefly-forest',-.31,.32],['hidden-lotus',.34,.36],['downstream-valley',.18,.43],['entrance',0,.46]].map(([id,x,z])=>Object.freeze({id,x:x*s,z:z*s})));
 return Object.freeze({scale,playableHalf:b,visibleHalf:extent,pond,gate,sakura,join,crest,foot,tributaries,confluence,waterfall,outlet,zones,routes:Object.freeze([...tributaries,confluence,waterfall,outlet])});
}
export const valley=createValleyLayout();
export function insidePlayable(x,z,l=valley){return Math.max(Math.abs(x),Math.abs(z))<=l.playableHalf;}
export function pondRadius(x,z,l=valley){const p=l.pond;return Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz);}
export function pondDepth(x,z,l=valley){return l.pond.maxDepth*(1-smooth((pondRadius(x,z,l)-.18)/.82));}
function nearest(x,z,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
 return {distance:Math.hypot(x-a.x-t*dx,z-a.z-t*dz),height:a.y+(b.y-a.y)*t};
}
// Continuous terrain and channel bed sample. Mesh adapter must add cliff/bridge
// collision, falls rock geometry and walkable path grading separately.
export function terrainHeight(x,z,l=valley){
 const s=l.scale.playableSize,m=l.scale.mountainRelief;
 let h=2+3*Math.sin(x/s*13)*Math.cos(z/s*10)+2.8*Math.sin((x+z)/s*18);
 const ridge=smooth((-z/s-.17)/.36);
 h+=ridge*m*(.50+.26*Math.sin(x/s*18+1)+.16*Math.cos(x/s*35));
 h+=smooth((Math.abs(x)/s-.34)/.16)*m*.17;
 const edge=Math.max(Math.abs(x),Math.abs(z))-l.playableHalf;
 if(edge>0){const t=smooth(edge/85),outer=m*(.36+.23*Math.sin(x*.023+z*.012)+.19*Math.cos(z*.031-x*.016));h=h*(1-t)+Math.max(3,outer)*t;}
 // Resolve the pond shore before shaping channels. Only the outlet can
 // cut through the pond bed. All other underwater terrain retains pond depth.
 const p=pondRadius(x,z,l),inside=p<=1;
 if(inside)h=l.pond.level-pondDepth(x,z,l);
 else if(p<1.13)h=l.pond.level+(h-l.pond.level)*smooth((p-1)/.13);
 const base=h, candidates=[];
 let weighted=0,total=0,maxw=0;
 for(const r of l.routes){
  if(inside&&r.id!=='outlet')continue;
  let best=null;
  for(let i=1;i<r.points.length;i++){
   const n=nearest(x,z,r.points[i-1],r.points[i]);
   if(!best||n.distance<best.distance-1e-8||(Math.abs(n.distance-best.distance)<=1e-8&&n.height<best.height))best=n;
  }
  const half=r.width*.5,margin=1.25;
  const w=1-smooth((best.distance-half-margin)/Math.max(7,r.width*.55));
  if(w<=0)continue;
  const cap=best.height-(r.id==='dragon-gate-falls'?1.15:1.10);
  const target=inside?Math.min(base,cap):cap;
  weighted+=target*w*w;total+=w*w;maxw=Math.max(maxw,w);
  candidates.push({target,w});
 }
 // Fill high headwaters with actual terrain, then enforce lower-channel
 // clearance at overlaps without a discontinuous switch at the bank.
 if(total)h=base+(weighted/total-base)*maxw;
 const shaped=h;
 for(const {target,w} of candidates)h=Math.min(h,shaped+(Math.min(shaped,target)-shaped)*w);
 // Retain the visible gate-front approach. Side-pier foundations and
 // the waterfall cliff face are independent geometry, not terrain spikes.
 const g=l.gate,dx=Math.abs(x-g.x),dz=z-g.z;
 if(!inside&&dz>=2 && dz<26 && dx<g.width*.5+3){
  const side=1-smooth((dx-g.width*.5)/3);
  const along=smooth((dz-2)/4)*(1-smooth((dz-19)/7));
  const ceiling=Math.max(l.pond.level-0.8,g.y-(dz/26)*l.scale.fallsHeight-1.2);
  h=Math.min(h,h+(Math.min(h,ceiling)-h)*side*along);
 }
 return h;
}
export function worldChunk(x,z,chunkSize=50){
 if(!Number.isFinite(chunkSize)||chunkSize<=0)throw new RangeError('invalid chunk size');
 return [Math.floor(x/chunkSize),Math.floor(z/chunkSize)];
}
