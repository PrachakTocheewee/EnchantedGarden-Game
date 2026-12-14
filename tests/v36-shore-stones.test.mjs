import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
import {helper,patchShoreStones,stageShoreStones} from '../tools/stage-v36-shore-stones.mjs';
// Same radial function as exact stone-form.js (SHA1 3650cf6c44ae7fc6e0855f3ba2efb5c846a327eb).
const stoneSurface=(x,y,z,variant=0)=>{const k=variant*1.618;return 1+.14*Math.sin(x*3.9+z*2.7+k)*Math.cos(y*4.3-z*2.1-k)+.075*Math.sin((y+.16*x-.12*z)*10.4+k)+.065*Math.sin(x*7.1+y*5.3+k)*Math.cos(z*6.7-x*1.7);};
const pondRadius=(x,z,p)=>Math.hypot((x-p[0])/p[2],(z-p[1])/p[3]);
const {weatheredStoneNormal:normal,shoreWetness:wet}=new Function('stoneSurface','pondRadius','WATER_LEVEL',helper.replaceAll('export function','function')+'\nreturn {weatheredStoneNormal,shoreWetness}')(stoneSurface,pondRadius,-.055);
const unit=v=>{const l=Math.hypot(...v);return v.map(a=>a/l);};const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const surface=(v,k)=>{const u=unit(v),r=stoneSurface(...u,k);return u.map(x=>x*r)};
test('normal is unit, outward and perpendicular to deformed surface tangent (5 variants, 2000 points)',()=>{for(let k=0;k<5;k++)for(let i=0;i<400;i++){const y=1-2*i/399,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.399963,v=[r*Math.cos(a),y,r*Math.sin(a)],n=normal(...v,k);assert.ok(Math.abs(Math.hypot(...n)-1)<1e-12);assert.ok(dot(v,n)>0);for(let j=0;j<3;j++){const plus=v.slice(),minus=v.slice();plus[j]+=.0001;minus[j]-=.0001;const s=surface(plus,k),t=surface(minus,k),der=s.map((x,l)=>(x-t[l])/.0002);assert.ok(Math.abs(dot(n,der))<.00003);}}});
test('same direction produces same normal regardless of vertex length',()=>{const v=unit([1,2,3]);for(let k=0;k<5;k++){const a=normal(...v,k),b=normal(...v.map(x=>x*1.2),k);assert.ok(a.every((x,i)=>Math.abs(x-b[i])<1e-10));}});
test('wet tint is bounded and restricted to shoreline contact',()=>{const p=[0,-1,9.2,6];assert.equal(wet(20,0,p,0,.2),0);assert.equal(wet(9.2,-1,p,.5,.1),0);assert.ok(wet(9.2,-1,p,.02,.2)>0);for(let i=0;i<1000;i++){const w=wet(i*.02,-1,p,i*.0001,.2);assert.ok(w>=0&&w<=1);}});
test('unknown source rejected without write',()=>{const dir=mkdtempSync(join(tmpdir(),'shore-test-'));try{mkdirSync(join(dir,'3d-lab'));const file=join(dir,'3d-lab/weathered-stones.js');writeFileSync(file,'wrong');assert.throws(()=>stageShoreStones(dir,{apply:true}),/Not exact/);assert.equal(readFileSync(file,'utf8'),'wrong');assert.throws(()=>patchShoreStones('wrong'),/unique/);}finally{rmSync(dir,{recursive:true,force:true});}});
