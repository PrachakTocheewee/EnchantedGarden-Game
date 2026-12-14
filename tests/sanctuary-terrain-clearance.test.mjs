import test from 'node:test';
import assert from 'node:assert/strict';
import {valley,terrainHeight,pondDepth} from '../3d-lab/valley-600-layout.mjs';
import {sanctuaryWaterMeshes} from '../3d-lab/sanctuary-water-ribbon.mjs';
test('all three water mesh tiers keep terrain below ribbon vertices',()=>{
 let samples=0;
 for(const quality of ['Low','Medium','High']){
  const m=sanctuaryWaterMeshes(valley,quality);
  for(const r of [...m.feeder,m.inlet,m.waterfall,m.outlet]){
   const a=r.positions;
   for(let i=0;i<a.length;i+=3){
    assert.ok(terrainHeight(a[i],a[i+2])<=a[i+1]+.001,r.id+' at '+i/3);
    samples++;
   }
  }
 }
 assert.equal(samples,24230);
});
test('channel centres retain terrain support',()=>{
 for(const r of [...valley.tributaries,valley.confluence]){
  for(let i=1;i<r.points.length;i++){
   const a=r.points[i-1],b=r.points[i];
   for(const t of [.1,.3,.5,.7,.9]){
    const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t;
    const gap=y-terrainHeight(x,z);assert.ok(gap>=0&&gap<6,r.id+' '+gap);
   }
  }
 }
});
test('central pond retains original bathymetry away from outlet',()=>{
 for(const [x,z] of [[0,26],[-60,26],[0,-20],[-40,60]])assert.ok(Math.abs(terrainHeight(x,z)+pondDepth(x,z))<1e-8);
});
