import {sampleLight,render,sky} from './lighting.mjs';
function check(value,label){if(!value)throw Error(label)}
const noon=Date.UTC(2026,2,21,5);
check(sampleLight(noon).hour===12,'Bangkok');
check(sampleLight(noon).day===1&&sampleLight(noon+43200000).day===0,'night');
for(const type of ['Solar','Lunar','Eclipse']){
  const start=noon+(type==='Lunar'?43200000:0),event={type,start,duration:10000};
  for(const t of [-1,0,10000,10001])check(
    JSON.stringify(sampleLight(start+t,event))===JSON.stringify(sampleLight(start+t)),'restore '+type);
  check(sampleLight(start+5000,event).weights[type]>.99,type);
}
let prev;
for(let m=0;m<1440;m++){
  const l=sampleLight(noon+m*60000);
  check(Math.abs(Math.hypot(...l.sun)-1)<1e-8,'unit');
  if(prev)check(Math.abs(prev.day-l.day)<.04,'transition');
  prev=l;
  for(const d of [l.sun,l.moon,[0,1,0],[1,0,0]])check(sky(d,l,m).every(v=>Number.isFinite(v)&&v>=0),'sky');
}
for(const pitch of [-.9,0,.55]){
  const out=new Uint8ClampedArray(96*54*4);
  render(out,96,54,sampleLight(noon),0,0,pitch);
  const day=out.reduce((a,b)=>a+b);
  render(out,96,54,sampleLight(noon+43200000),0,0,pitch);
  check(day>out.reduce((a,b)=>a+b),'night contrast');
}
