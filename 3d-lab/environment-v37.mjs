// V37 environment profiles. Pure data and sampling, independent of the renderer.
// The existing eight dragon profiles and transformation logic are not changed.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
const fish=(id,name,base,patch,scale,fin,depth,pattern)=>Object.freeze({id,name,base,patch,scale,fin,depth,pattern});
export const koiV37=Object.freeze([
 fish('kohaku','Kohaku',0xf2e6d0,0xc64424,1.04,1,.48,'red-islands'),
 fish('sanke','Sanke',0xf4e8d7,0xd4542b,.92,.95,.72,'red-black-islands'),
 fish('showa','Showa',0x343c3c,0xe5a46b,1.08,1.05,.9,'black-red-white'),
 fish('asagi','Asagi',0x7897a8,0xd88b55,1.02,1,.83,'reticulated'),
 fish('butterfly','Butterfly Koi',0xe3b84e,0xf8e4ad,1.14,1.65,.56,'gold-longfin'),
 fish('platinum','Platinum Ogon',0xfafafa,0xfafafa,.98,1.1,.66,'solid'),
 fish('yamabuki','Yamabuki Ogon',0xe7b63f,0xffe38e,1.06,1,.93,'gold-metallic'),
 fish('shusui','Shusui',0x91b6cb,0xe67b4c,.88,.88,.76,'dorsal-scale'),
 fish('karasu','Karasu',0x16191c,0x16191c,1.12,1.08,1.05,'solid'),
 fish('tancho','Tancho',0xf4f2e9,0xd8322a,.94,.96,.53,'head-disc'),
 fish('ochiba','Ochiba Shigure',0x85878b,0x986442,1.18,1.14,1.19,'brown-islands'),
 fish('kujaku','Kujaku',0xddd9c6,0xdb7440,.9,1.03,.82,'metallic-net')
]);
// Apply to the existing gate-local frame, not hard-coded world axes.
export function signatureTreeLayout({gate,side,front,clearance=2.8,oldSakura,oldMaple}){
 if(![gate,side,front,oldSakura,oldMaple].every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)))throw new TypeError('2D anchors required');
 const l=Math.hypot(...side);if(l<1e-6||!Number.isFinite(clearance)||clearance<=0)throw new RangeError('Invalid gate clearance');
 const n=side.map(v=>v/l);
 return {sakuraLeft:{x:gate[0]-n[0]*clearance,z:gate[1]-n[1]*clearance,canopyScale:1.18,seed:41},sakuraRight:{x:gate[0]+n[0]*clearance,z:gate[1]+n[1]*clearance,canopyScale:1.1,seed:82},maple:{x:oldSakura[0],z:oldSakura[1]},formerMaple:[...oldMaple]};
}
// Light source vectors come from the existing Bangkok sky calculation.
// No artificial lanterns. Moon contribution requires a visible moon.
export function environmentLight({sunAltitude=45,moonAltitude=-10,moonPhase=1}={}){
 const day=smooth((sunAltitude+6)/12),high=smooth((sunAltitude-1)/32);
 const moon=smooth(moonAltitude/25)*clamp(moonPhase,0,1)*(1-day);
 return {sunVisible:sunAltitude>-.83,moonVisible:moonAltitude>0,dayBlend:day,
 sunDirect:day*(.2+2.45*high),moonDirect:.62*moon,
 ambient:.15+.52*day+.11*moon,exposure:1.03+.12*(1-day),
 naturalGlow:1-day,lanterns:false};
}
// Non-periodic river cross section with shallow banks, a deeper channel and pools.
// u is across the river, v is distance downstream, both in [0,1].
export function riverDetail(u,v){
 u=clamp(u,0,1);v=clamp(v,0,1);
 const edge=Math.sin(Math.PI*u)**.8;
 const axis=.5+.09*Math.sin(19*v)+.043*Math.sin(43*v+1.7);
 const pool=.5+.5*Math.sin(22*v+.6*Math.sin(11*v));
 const depth=.025+edge*(.10+.18*Math.exp(-((u-axis)**2)/.055)+.14*pool);
 const current=(.18+.68*edge)*(1-.48*pool);
 const gravel=.5+.25*Math.sin(u*59+v*137)+.2*Math.sin(u*83-v*73);
 const bank=1-smooth(Math.min(u,1-u)/.23);
 return {depth,current,gravel,bank,plantAffinity:bank*.85+(1-bank)*(.12+.14*pool),transmission:Math.exp(-.95*depth)};
}
// Stable shoreline/bed scatter; a renderer can instance these samples.
export function riverScatter(count,seed=37){
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const out=[];
 for(let i=0;i<count;i++){
  const v=(i+rand())/count,u=rand(),p=riverDetail(u,v),r=rand();
  const kind=p.bank>.5?(r<.38?'moss-rock':r<.72?'fern':'clover'):(r<.22?'aquatic-plant':r<.76?'pebble':'river-stone');
  out.push({u,v,kind,scale:.65+rand()*.8,rotation:rand()*Math.PI*2,depth:p.depth});
 }
 return out;
}
