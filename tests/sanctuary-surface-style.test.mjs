import test from 'node:test';import assert from 'node:assert/strict';
import {sanctuarySurfaceTint,sanctuaryWetSrgb,sanctuaryRockUvPerMetre} from '../3d-lab/sanctuary-surface-style.mjs';
test('waterfall rock, gravel and sediment share a restrained wet mineral grade',()=>{
 for(let i=0;i<=100;i++){const w=i/100,a=sanctuarySurfaceTint('rock',w,.8);
 assert.deepEqual(a,sanctuarySurfaceTint('gravel',w,.8));assert.deepEqual(a,sanctuarySurfaceTint('sediment',w,.8));
 assert.ok(Math.max(...a)-Math.min(...a)<.07);assert.ok(a.every(v=>v>=.66&&v<=1));}
 assert.equal(sanctuaryRockUvPerMetre,.45);
});
test('vegetation and roots retain their native pigment and dampness is continuous',()=>{
 for(const kind of ['moss','fern','sedge','root','rock']){
 assert.deepEqual(sanctuarySurfaceTint(kind,0,1),[1,1,1]);
 let prev=[1,1,1];for(let i=1;i<=100;i++){const v=sanctuarySurfaceTint(kind,i/100,1);
 assert.ok(v.every((x,j)=>x<=prev[j]&&prev[j]-x<.004));prev=v;}
 }
});
test('sRGB maps and linear instance multipliers apply equivalent wetness',()=>{
 const decode=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
 for(const kind of ['rock','soil','moss'])for(const w of [0,.25,.5,1]){
 const a=[.39,.41,.38],b=sanctuaryWetSrgb(a,kind,w),t=sanctuarySurfaceTint(kind,w,1);
 assert.ok(b.every((v,i)=>Math.abs(decode(v)-decode(a[i])*t[i])<1e-10));}
});
