// Optional WebGL2 timing. Never stall the GPU; unsupported/disjoint samples are null.
export function createFrameProbe(renderer, {maxPending=4, clock=()=>performance.now()}={}) {
 const gl=renderer.getContext();
 let ext=null;try{ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');}catch{}
 const pending=[];
 let disposed=false;
 function poll(){
  if(!ext||disposed)return null;
  if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
   for(const q of pending)gl.deleteQuery(q);
   pending.length=0;return null;
  }
  const q=pending[0];
  if(!q||!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))return null;
  pending.shift();
  const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;
  gl.deleteQuery(q);return ms;
 }
 return {
  measure(render){
   if(disposed)throw new Error('Frame probe disposed');
   let gpuMs=null;try{gpuMs=poll();}catch{ext=null;}const info=renderer.info, previous=info.autoReset;
   info.autoReset=false;info.reset();
   let q=null;
   const start=clock();
   try {
    try{if(ext&&pending.length<maxPending&&!gl.getParameter(ext.GPU_DISJOINT_EXT)&&!gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){
     q=gl.createQuery();if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q);
    }}catch{q=null;ext=null;}
    render();
    const {calls,triangles,points,lines}=info.render;
    return {cpuMs:clock()-start,gpuMs,calls,triangles,points,lines,gpuSampleIsDelayed:true};
   } finally {
    if(q){try{gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(q);}catch{ext=null;try{gl.deleteQuery(q);}catch{}}}
    info.autoReset=previous;
   }
  },
  dispose(){if(disposed)return;disposed=true;for(const q of pending)gl.deleteQuery(q);pending.length=0;}
 };
}
