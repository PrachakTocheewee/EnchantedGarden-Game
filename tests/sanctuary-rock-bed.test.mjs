import test from 'node:test';import assert from 'node:assert/strict';
import {valley,terrainHeight} from '../3d-lab/valley-600-layout.mjs';
import {sanctuaryWaterMeshes} from '../3d-lab/sanctuary-water-ribbon.mjs';
import {channelRockBed,sanctuaryRockBeds} from '../3d-lab/sanctuary-rock-bed.mjs';
test('six rock beds remain below matching water surface at every quality',()=>{
 for(const quality of ['Low','Medium','High']){
 const w=sanctuaryWaterMeshes(valley,quality),rs=[...w.feeder,w.inlet,w.waterfall,w.outlet],beds=sanctuaryRockBeds({quality});
 assert.equal(beds.length,6);
 for(let k=0;k<beds.length;k++){const b=beds[k],r=rs[k];assert.equal(b.topCount,r.positions.length/3);for(let i=0;i<b.topCount;i++){assert.equal(b.positions[i*3],r.positions[i*3]);assert.equal(b.positions[i*3+2],r.positions[i*3+2]);assert.ok(b.positions[i*3+1]<r.positions[i*3+1]-.15);}}
 }
});
test('side skirts penetrate ground and all indices are valid',()=>{
 for(const b of sanctuaryRockBeds()){const p=b.positions;assert.ok(p.every(Number.isFinite));assert.ok(b.indices.every(i=>i<p.length/3));assert.equal(b.colors.length,p.length);assert.equal(b.uvs.length,p.length/3*2);
 for(let j=b.topCount;j<p.length/3;j++)assert.ok(p[3*j+1]<=terrainHeight(p[3*j],p[3*j+2])-.17);}
});
test('rock material variation is bounded and repeatable',()=>{const a=sanctuaryRockBeds({quality:'Low'}),b=sanctuaryRockBeds({quality:'Low'});for(let i=0;i<a.length;i++){assert.ok(a[i].colors.every((v,j)=>v>=0&&v<=1&&v===b[i].colors[j]));assert.ok(a[i].positions.every((v,j)=>v===b[i].positions[j]));}});
