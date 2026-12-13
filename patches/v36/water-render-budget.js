// Render resolution is bounded by the selected visual tier, including high-DPI screens.
export function renderPixelRatio(width,height,dpr,quality){
 const pixels=Math.max(1,width)*Math.max(1,height),limit=quality==='High'?2800000:quality==='Medium'?1300000:650000,cap=quality==='High'?2:quality==='Medium'?1.5:1;
 return Math.min(Math.max(.5,Number.isFinite(dpr)?dpr:1),cap,Math.sqrt(limit/pixels));
}
// Water2 recursively renders reflection/refraction. Reuse primary shadow maps.
export function withExistingShadows(renderer,callback){
 const shadow=renderer.shadowMap,auto=shadow.autoUpdate,dirty=shadow.needsUpdate;
 shadow.autoUpdate=false;shadow.needsUpdate=false;
 try{return callback()}finally{shadow.autoUpdate=auto;shadow.needsUpdate=dirty}
}
export function createShadowBudget(){
 let dirty=true,last=-Infinity;
 return {invalidate(){dirty=true},consume(now,{quality='Medium',playing=false,visible=true}={}){
  if(!visible||quality==='Low'||!Number.isFinite(now))return false;
  const interval=quality==='High'?1000/15:1000/8;
  if(!dirty&&(!playing||now-last<interval))return false;
  dirty=false;last=now;return true;
 }};
}
// Retain the original capture cadence outside morphs. During a morph, capture
// every frame unless two consecutive frame intervals exceed 33.3 ms. Reuse
// at most one intermediate capture with a stable camera and age <100 ms.
// Never throttle camera motion, an invalidation, or a morph transition.
export function createPondCaptureBudget(quality,{clock=()=>performance.now()}={}){
 const stride=quality==='Low'?3:quality==='Medium'?2:1;
 let framesUntilCapture=0,initialized=false,previousMorph=false;
 let lastFrame=-Infinity,lastCapture=-Infinity,slow=0,fast=0,pressure=false,skipped=0;
 const previousProjection=new Float64Array(16),previousTransform=new Float64Array(16);
 const changed=(previous,current)=>{if(current.length!==16)return true;for(let i=0;i<16;i++)if(!Number.isFinite(current[i])||Math.abs(current[i]-previous[i])>1e-4)return true;return false;};
 return {
  invalidate(){framesUntilCapture=0;skipped=1;},
  consume(projection,transform,force=false,morph=false){
   const now=clock(),dt=now-lastFrame;lastFrame=now;
   if(!Number.isFinite(dt)||dt<=0||dt>250){slow=fast=0;pressure=false;}
   else if(dt>1000/30){slow++;fast=0;if(slow>=2)pressure=true;}
   else if(dt<1000/40){fast++;slow=0;if(fast>=8)pressure=false;}
   else{slow=fast=0;}
   const transition=morph!==previousMorph;previousMorph=morph;
   const stable=initialized&&!changed(previousProjection,projection)&&!changed(previousTransform,transform);
   const age=now-lastCapture;
   const canReuse=morph?pressure&&skipped===0&&age>=0&&age<100:framesUntilCapture>0;
   if(!force&&!transition&&stable&&canReuse){framesUntilCapture=Math.max(0,framesUntilCapture-1);skipped++;return false;}
   if(projection.length===16&&transform.length===16){previousProjection.set(projection);previousTransform.set(transform);initialized=true;}else initialized=false;
   lastCapture=now;skipped=0;framesUntilCapture=stride-1;return true;
  }
 };
}
