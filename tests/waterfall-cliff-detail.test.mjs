import test from 'node:test';import assert from 'node:assert/strict';
import {valley,terrainHeight} from '../3d-lab/valley-600-layout.mjs';
import {cliffSites,cliffOutcrop} from '../3d-lab/waterfall-cliff-detail.mjs';
test('outcrops stay outside gate and waterfall clearance on both flanks',()=>{
 for(const q of ['Low','Medium','High'])for(const s of cliffSites(valley,q)){
 const g=cliffOutcrop(s);assert.ok(s.base<terrainHeight(s.x,s.z));
 for(let i=0;i<g.positions.length;i+=3)assert.ok(Math.abs(g.positions[i]-valley.gate.x)>Math.max(valley.gate.width,valley.scale.fallsWidth)/2+1);
 }
});
test('closed rock topology, finite geometry and restrained vertex tint',()=>{
 for(const s of cliffSites()){
 const g=cliffOutcrop(s),edges=new Map();
 assert.ok(g.positions.every(Number.isFinite));assert.ok(g.colors.every(v=>v>=.65&&v<=1));assert.equal(g.colors.length,g.positions.length);
 for(let i=0;i<g.indices.length;i+=3){const tri=g.indices.slice(i,i+3);for(let j=0;j<3;j++){const a=tri[j],b=tri[(j+1)%3],k=Math.min(a,b)+':'+Math.max(a,b);edges.set(k,(edges.get(k)||0)+1);}}
 assert.ok([...edges.values()].every(v=>v===2));
 }
});
test('fixed geometry budget and repeatable sites',()=>{
 const a=cliffSites(),b=cliffSites();assert.deepEqual(a,b);
 assert.equal(a.length,18);const triangles=a.reduce((n,s)=>n+cliffOutcrop(s).indices.length/3,0);assert.ok(triangles<4000);
});