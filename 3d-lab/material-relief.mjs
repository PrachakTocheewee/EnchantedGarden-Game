// Stable UV-space relief: texture resolution must not change the material slope.
export const RELIEF_STEP=1/256;
export const RELIEF_DEPTH=Object.freeze({grass:.015,petal:.009,leaf:.018,bark:.024});
export function reliefNormal(sample,u,v,depth,periodic=false){
 const e=RELIEF_STEP, bound=x=>periodic?x:Math.max(0,Math.min(1,x));
 const a=bound(u-e),b=bound(u+e),c=bound(v-e),d=bound(v+e);
 const dx=depth*(sample(b,v)-sample(a,v))/Math.max(b-a,1e-8);
 const dy=depth*(sample(u,d)-sample(u,c))/Math.max(d-c,1e-8);
 const l=Math.hypot(dx,dy,1);
 return [Math.round(127.5-127.5*dx/l),Math.round(127.5-127.5*dy/l),Math.round(127.5+127.5/l),255];
}
