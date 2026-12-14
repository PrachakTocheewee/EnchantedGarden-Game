// Run with V36_SOURCE_ROOT pointing to the verified original source tree.
import test from 'node:test';import assert from 'node:assert/strict';
import {wakeIntersects,patchWakeOptics,patchCaustics,stageWaterOptics} from '../tools/stage-v36-water-optics.mjs';
import {readFileSync,mkdtempSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const root=process.env.V36_SOURCE_ROOT;
const sha=p=>createHash('sha1').update(readFileSync(p)).digest('hex');
const sourceTest={skip:!root?'Set V36_SOURCE_ROOT to verified original source':false};
async function original(){const p=resolve(root,'3d-lab/koi-wake.mjs');assert.equal(sha(p),'1f8c88bb3c43230702c285e6352b3f623cb73042');return import(pathToFileURL(p).href);}
test('discarded wake contribution below one millionth even with 12 overlapping events',sourceTest,async()=>{
 const {wakeSlope}=await original();let max=0,skipped=0,kept=0;for(let i=0;i<180;i++){const age=i*.01;for(let j=0;j<1200;j++){const r=j*.005;if(!wakeIntersects(r,0,age)){skipped++;max=Math.max(max,Math.hypot(...wakeSlope(r,0,age,{x:0,z:0,birth:0,strength:1})));}else kept++;}}
 assert.ok(max*12<1e-6);assert.ok(skipped>kept);console.log({maxOmittedSlope:max,samples:skipped+kept,skipped,kept});
});
test('ring peak retained, distant pixels rejected',()=>{for(let i=0;i<180;i++){const a=i*.01;assert.ok(wakeIntersects(.06+.68*a,0,a));assert.ok(!wakeIntersects(20,20,a));}});
test('staging exact source and refusal on second application',sourceTest,t=>{const dir=mkdtempSync(join(tmpdir(),'wake-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));mkdirSync(join(dir,'3d-lab'));const p=join(dir,'3d-lab/koi-wake.mjs');copyFileSync(resolve(root,'3d-lab/koi-wake.mjs'),p);const before=readFileSync(p,'utf8');assert.equal(stageWaterOptics(dir,{apply:true}).applied,true);assert.equal(readFileSync(p,'utf8'),patchWakeOptics(before));assert.equal(readFileSync(p+'.v36-original','utf8'),before);assert.throws(()=>stageWaterOptics(dir,{apply:true}),/Not exact/);});
test('existing shader fallback remains unchanged',sourceTest,async()=>{const {patchKoiWake}=await original();const v='unrelated',f='unrelated';assert.deepEqual(patchKoiWake(v,f),{vertex:v,fragment:f,applied:false});assert.throws(()=>patchWakeOptics('unrelated'),/unique/);});
test('caustics fade only on shallow edge of actual V36 basin shader',sourceTest,()=>{const p=resolve(root,'3d-lab/realistic-water.js');assert.equal(sha(p),'a1d6f37eba7f73c8a51dc4f9b6199d5f7f5a2b22');const source=readFileSync(p,'utf8');const patched=patchCaustics(source);assert.equal(patched.replace('*smoothstep(.025,.16,depth)',''),source);assert.throws(()=>patchCaustics(patched),/unique/);assert.throws(()=>patchCaustics('wrong'),/unique/);});
