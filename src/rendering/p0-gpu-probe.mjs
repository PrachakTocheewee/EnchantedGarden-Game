// Nonblocking WebGL2 GPU timing. Call around the complete render pipeline.
// No gl.finish/readPixels; unsupported or disjoint samples are not zero.
export function createGpuProbe(gl, maxPending=8) {
 if(!Number.isInteger(maxPending)||maxPending<1) throw new RangeError('maxPending');
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 const pending=[]; let active=null;
 function clear(){for(const p of pending) gl.deleteQuery(p.query);pending.length=0;}
 return {
 supported:!!ext,
 begin(phase='normal'){
  if(!ext||active||pending.length>=maxPending||gl.isContextLost()) return false;
  const query=gl.createQuery(); if(!query)return false;
  gl.beginQuery(ext.TIME_ELAPSED_EXT,query);active={query,phase};return true;
 },
 end(){if(!active)return;gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(active);active=null;},
 poll(emit){
  if(!ext||active)return;
  if(gl.isContextLost()||gl.getParameter(ext.GPU_DISJOINT_EXT)){clear();return;}
  while(pending.length){
   const p=pending[0];
   if(!gl.getQueryParameter(p.query,gl.QUERY_RESULT_AVAILABLE))break;
   const ms=gl.getQueryParameter(p.query,gl.QUERY_RESULT)/1e6;
   pending.shift();gl.deleteQuery(p.query);
   if(Number.isFinite(ms)&&ms>=0)emit(p.phase,ms);
  }
 },
 dispose(){if(active){if(!gl.isContextLost())gl.endQuery(ext.TIME_ELAPSED_EXT);gl.deleteQuery(active.query);active=null;}clear();}
 };
}
export function readRenderCounters(renderer){
 const r=renderer.info.render,m=renderer.info.memory;
 return {calls:r.calls,triangles:r.triangles,points:r.points,lines:r.lines,textures:m.textures,geometries:m.geometries};
}
