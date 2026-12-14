import test from 'node:test';import assert from 'node:assert/strict';
import {patchV36Bettas} from '../tools/stage-v36-bettas.mjs';
const fixture=\`import {inHeadwater} from './forest-water-profile.js';
import {buildCascade,buildKoiSchool,buildPondSurface} from './realistic-water.js';
let aquaticPlants=null,forestEcology=null;
function dispose(){if(!world)return;aquaticPlants=null;
function build(){reviewEvidence.reset();
if(real){wildlife=buildWoodlandLife(world,p,quality);
function updateMotion(){setGardenWindTime(elapsed);\`;
test('patches only the exact V36 lifecycle anchors and injects live pond callbacks',()=>{
 const s=patchV36Bettas(fixture);
 for(const x of ["WATER_LEVEL,pondDepth","nativeBettaAnchors","buildNativeBettas","nativeBettas?.dispose()","view.dataset.bettaCount='0'","depthAt:(x,z)=>pondDepth(x,z,p)","flowAt:(x,z)=>inHeadwater(x,z,p,.55)?1:0","clearanceAt:(x,z)=>pathClear(x,z)","nativeBettas?.update(elapsed)"])assert.ok(s.includes(x),x);
});
test('refuses missing or duplicate anchors without silently patching',()=>{
 assert.throws(()=>patchV36Bettas(''),/Expected one V36/);
 assert.throws(()=>patchV36Bettas(fixture+"\\n"+fixture),/Expected one V36/);
});
