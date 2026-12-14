// Artistic daylight intensity curve driven by the astronomical altitude.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const v=clamp(x);return v*v*(3-2*v)};
export function naturalLightProfile(altitude,night=false,moonVisible=false){
 if(night)return {direct:moonVisible?.48:.10,ambient:.47,exposure:1.02,warmth:0,shafts:0};
 const a=Number.isFinite(altitude)?altitude:45;
 const elevation=smooth((a+1)/32);
 return {direct:.12+2.65*elevation,ambient:.56+.14*elevation,exposure:1.04+.035*(1-elevation),warmth:1-smooth(a/35),shafts:smooth((a-8)/22)*.09};
}
// A near-horizontal or below-horizon source is unsuitable for the finite
// shadow volume; preserve azimuth and use a gently raised effective light.
export function gardenLightDirection(v,fallback){
 if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)||Math.hypot(...v)<1e-6)return [...fallback];
 const y=Math.max(.13,v[1]),len=Math.hypot(v[0],y,v[2]);return [v[0]/len,y/len,v[2]/len];
}
