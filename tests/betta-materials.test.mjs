import test from 'node:test';import assert from 'node:assert/strict';
import {bettaProfiles} from '../3d-lab/betta-habitat.mjs';
import {fishSkinSample,fishFinSample,fishTexturePixels} from '../3d-lab/betta-materials.mjs';
test('skin microdetail continuous at wrap and bounded for all profiles',()=>{for(const p of bettaProfiles)for(let i=0;i<=32;i++){const u=i/32,a=fishSkinSample(p,u,0),b=fishSkinSample(p,u,1);assert.ok(a.color.every((v,k)=>v>=0&&v<=1&&Math.abs(v-b.color[k])<1e-8));assert.ok(a.height>=0&&a.height<=1);}});
test('fin root opaque and tip visibly translucent, rays vary',()=>{for(const p of bettaProfiles){assert.ok(fishFinSample(p,.2,0).alpha>fishFinSample(p,.2,1).alpha);assert.ok(fishFinSample(p,.01,.6).height!==fishFinSample(p,.02,.6).height);}});
test('maps have matching RGBA dimensions and meaningful alpha and bump',()=>{for(const kind of ['skin','fin']){const a=fishTexturePixels(bettaProfiles[0],kind,64);for(const k of ['color','bump','rough'])assert.equal(a[k].length,64*64*4);assert.ok(new Set(a.bump.filter((_,i)=>i%4===0)).size>10);if(kind==='fin')assert.ok(a.color.some((v,i)=>i%4===3&&v<180));else assert.ok(a.color.every((v,i)=>i%4!==3||v===255));}});
