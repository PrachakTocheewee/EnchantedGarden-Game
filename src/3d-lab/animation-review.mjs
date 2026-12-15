// Review camera paths derived from the existing V07 garden viewpoints, not a new scene.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=t=>t*t*t*(10+t*(-15+6*t));
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function reviewShots(p=[0,-1,9.2,6]){
 const [x,z,rx,rz]=p;
 // Cut between distant subjects; dolly only within each shot to avoid crossing trees and water.
 return [
 {id:'pond',label:'Koi / clear water',seconds:9,target:[x,.12,z],from:[x+3.8,4.4,z+rz+3.6],to:[x+1.4,3.5,z+rz+3]},
 {id:'waterfall',label:'Waterfall / foam / moss',seconds:7,target:[x-rx-.9,1.65,z-.2],from:[x-rx+4.8,3.9,z+6.3],to:[x-rx+3.8,3.2,z+5.2]},
 {id:'river',label:'Forest river / flowing water',seconds:7,target:[x-rx-11,2.8,z+.4],from:[x-rx-7,6,z+8],to:[x-rx-8.5,5.4,z+7]},
 {id:'trees',label:'Tree silhouettes / foliage / wind',seconds:8,target:[-11,3,8.5],from:[-5,3.6,14],to:[-6.1,4.4,14.6]},
 {id:'meadow',label:'Grass / flowers / forest floor',seconds:7,target:[0,.65,9],from:[1.8,2.2,13.5],to:[.4,1.8,12.7]},
 {id:'sky',label:'Sky / clouds / daylight',seconds:7,target:[1,9,-13],from:[1,3.2,-19],to:[2.5,3.6,-20]},
 {id:'night',label:'Night / wildlife / pond',seconds:8,night:true,target:[x,1.3,z],from:[x+rx*.72,5.2,z+rz+3],to:[x+rx*.55,4.7,z+rz+4]}
 ];
}
export function sampleReview(shots,seconds){
 if(!shots.length||!Number.isFinite(seconds))throw new RangeError('Invalid review timeline');
 const duration=shots.reduce((a,s)=>a+s.seconds,0),t=clamp(seconds,0,duration);let start=0;
 for(let i=0;i<shots.length;i++){const s=shots[i],end=start+s.seconds;if(t<end||i===shots.length-1){const progress=clamp((t-start)/s.seconds,0,1);return {id:s.id,label:s.label,night:!!s.night,index:i,total:shots.length,position:mix(s.from,s.to,smooth(progress)),target:[...s.target],progress,elapsed:t,duration,done:t>=duration};}start=end;}
}
