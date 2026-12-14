// Standalone P0 frame sampler; no renderer dependency or visual changes.
export function createFrameProbe(capacity=2048) {
 if(!Number.isInteger(capacity)||capacity<1) throw new RangeError('capacity');
 const buffers={normal:new Float64Array(capacity),morph:new Float64Array(capacity)};
 const counts={normal:0,morph:0}; let previous=null, phase=null;
 return {
  sample(now,morph=false) {
   if(!Number.isFinite(now)) throw new TypeError('timestamp');
   const next=morph?'morph':'normal';
   if(previous!==null && now>previous && phase===next) {
    const n=counts[next]++; buffers[next][n%capacity]=now-previous;
   }
   previous=now; phase=next;
  },
  resetClock(){previous=null;phase=null;},
  report(){
   const result={};
   for(const key of Object.keys(buffers)){
    const n=Math.min(counts[key],capacity);
    const a=Array.from(buffers[key].subarray(0,n)).sort((a,b)=>a-b);
    const q=p=>n?a[Math.max(0,Math.ceil(n*p)-1)]:null;
    result[key]={samples:n,totalSamples:counts[key],medianMs:q(.5),p95Ms:q(.95),p99Ms:q(.99),worstMs:q(1)};
   }
   return result;
  }
 };
}
