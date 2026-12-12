// Candidate replacement for V36 src/3d-lab/natural-light-profile.js.
// Preserve all public fields and astronomical direction conventions.
// Local artistic lighting only: does not change celestial disc geometry or sky exposure independently.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const v=clamp(x);return v*v*(3-2*v)};
export function naturalLightProfile(altitude,night=false,moonVisible=false){
 if(night)return {direct:moonVisible?.54:.10,ambient:moonVisible?.45:.43,exposure:1.02,warmth:0,shafts:0};
 const a=Number.isFinite(altitude)?altitude:45;
 const elevation=smooth((a+1)/32),golden=smooth((a+1)/7)*(1-smooth((a-8)/23));
 return {direct:.12+2.65*elevation,ambient:.56+.14*elevation,exposure:1.04+.035*(1-elevation),warmth:1-smooth(a/35),shafts:Math.min(.12,smooth((a-8)/22)*.09+golden*.025)};
}
export function gardenLightDirection(v,fallback){
 if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)||Math.hypot(...v)<1e-6)return [...fallback];
 const y=Math.max(.13,v[1]),len=Math.hypot(v[0],y,v[2]);return [v[0]/len,y/len,v[2]/len];
}
