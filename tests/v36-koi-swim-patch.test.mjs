import test from 'node:test';import assert from 'node:assert/strict';
import {KOI_SWIM_HELPER,patchKoiSwim} from '../tools/v36-koi-swim-patch.mjs';
const clamp=v=>Math.max(0,Math.min(1,v));
const sway=(x,t,phase)=>.085*Math.pow(clamp((.25-x)/.69),1.5)*Math.sin(t*5.2+x*7+phase);
function fixture(segments,rings){const a=[];for(let j=0;j<=segments;j++)for(let k=0;k<=rings;k++)a.push(-.44+.87*j/segments,Math.cos(k/rings*2*Math.PI)*.12,Math.sin(k/rings*2*Math.PI)*.15);return Float32Array.from(a);}
test('all quality tiers match original float32 vertex positions exactly',()=>{
 for(const [segments,rings] of [[16,12],[28,16],[40,20]]){
  const rest=fixture(segments,rings),array=new Float32Array(rest.length),expected=new Float32Array(rest.length),attr={array,count:rest.length/3};let calls=0;
  const fn=new Function('koiSwimSway',KOI_SWIM_HELPER+'\nreturn updateKoiSwimPositions')((...a)=>{calls++;return sway(...a)});
  for(let frame=0;frame<180;frame++){
   const t=frame/30,phase=frame*.013;calls=0;
   for(let i=0;i<rest.length;i+=3){expected[i]=rest[i];expected[i+1]=rest[i+1];expected[i+2]=rest[i+2]+sway(rest[i],t,phase);}
   fn(attr,rest,rings+1,t,phase);assert.deepEqual(array,expected);assert.equal(calls,segments+1);
  }
 }
});
test('patch refuses unknown renderer source',()=>assert.throws(()=>patchKoiSwim('unexpected source'),/Expected one/));
