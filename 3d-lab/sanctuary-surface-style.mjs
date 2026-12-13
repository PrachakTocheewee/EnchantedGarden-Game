// Common material grading for the central sanctuary.
// These are linear-light multipliers of the existing asset colours,
// never replacement colours. Use the existing scene light/tone mapping.
const sat=x=>Math.max(0,Math.min(1,x));
export const sanctuaryRockUvPerMetre=.45;
const mineral=['rock','gravel','sediment'];
const foliage=['moss','fern','sedge'];
export function sanctuarySurfaceTint(kind,wetness=0,tone=1){
 if(!Number.isFinite(wetness)||!Number.isFinite(tone))throw new RangeError('invalid surface tint');
 const w=sat(wetness),t=.88+.12*sat(tone);
 // Common neutral wet-stone appearance across waterfall, bank, and bed.
 // Damp vegetation is only slightly darker; no neon green/cyan overlay.
 const attenuation=mineral.includes(kind)?[.76,.80,.82]:foliage.includes(kind)?[.88,.90,.89]:[.81,.84,.85];
 return attenuation.map(v=>t*(1-w*(1-v)));
}
const decode=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const encode=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
// Procedural colour maps store sRGB; instance colours use linear factors.
export function sanctuaryWetSrgb(color,kind,wetness){
 const tint=sanctuarySurfaceTint(kind,wetness,1);
 return color.map((c,i)=>sat(encode(decode(sat(c))*tint[i])));
}
