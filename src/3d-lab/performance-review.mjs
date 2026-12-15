// Frame interval statistics (not CPU submission or GPU timer). Never count hidden/paused time.
export function createPerformanceReview({windowMs=5000,maxSamples=1200}={}){
 let previous=null,samples=[];
 return {reset(){previous=null;samples=[];},record(now){if(!Number.isFinite(now))return;if(previous!==null){const dt=now-previous;if(dt>0)samples.push({now,dt});}previous=now;while(samples.length&&(samples[0].now<now-windowMs||samples.length>maxSamples))samples.shift();},snapshot(){if(!samples.length)return null;const sorted=samples.map(s=>s.dt).sort((a,b)=>a-b);const mean=sorted.reduce((a,b)=>a+b,0)/sorted.length;const percentile=p=>sorted[Math.max(0,Math.ceil(sorted.length*p)-1)];return {samples:sorted.length,fps:1000/mean,meanMs:mean,p95Ms:percentile(.95),p99Ms:percentile(.99),over33Ms:sorted.filter(x=>x>1000/30).length,over50Ms:sorted.filter(x=>x>50).length};}};
}
