import {sampleLight,render} from './lighting.mjs';
const buffer=new Uint8ClampedArray(320*180*4);
const light=sampleLight(Date.UTC(2026,2,21,17));
const samples=[[],[]];
for(let i=-4;i<24;i++)for(const lit of [i&1,1-(i&1)]){
  const start=performance.now();
  render(buffer,320,180,light,i*.1,0,-.12,2,!!lit);
  if(i>=0)samples[lit].push(performance.now()-start);
}
for(const times of samples)times.sort((a,b)=>a-b);
console.log(samples.map(t=>({medianMs:(t[11]+t[12])/2,p95Ms:t[22],worstMs:t[23],throughput:24000/t.reduce((a,b)=>a+b)})));
