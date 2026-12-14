import test from 'node:test';import assert from 'node:assert/strict';
import {valley,pondRadius} from '../3d-lab/valley-600-layout.mjs';
import {sanctuaryWaterMeshes,buildWaterRibbon} from '../3d-lab/sanctuary-water-ribbon.mjs';
const midpoint=(m,i)=>Array.from(m.positions.slice((i*m.stride+Math.floor(m.stride/2))*3,(i*m.stride+Math.floor(m.stride/2))*3+3));
const near=(a,b)=>Math.abs(a-b)<1e-4;
test('three feeders join one downstream curtain; crest and impact match',()=>{
 const m=sanctuaryWaterMeshes();
 assert.equal(m.feeder.length,3);
 for(const r of m.feeder){const a=midpoint(r,r.rows-1);assert.ok(near(a[0],valley.join.x)&&near(a[1],valley.join.y)&&near(a[2],valley.join.z));}
 const c=midpoint(m.waterfall,0),f=midpoint(m.waterfall,m.waterfall.rows-1);
 assert.ok(near(c[1]-f[1],24)&&m.impact.insidePond);
 assert.ok(near(Math.hypot(m.waterfall.positions[0]-m.waterfall.positions[(m.waterfall.stride-1)*3],m.waterfall.positions[2]-m.waterfall.positions[(m.waterfall.stride-1)*3+2]),48));
 assert.ok(near(midpoint(m.inlet,m.inlet.rows-1)[1],c[1]));
 assert.ok(pondRadius(midpoint(m.outlet,0)[0],midpoint(m.outlet,0)[2])<1);
});
test('mesh indices, flow vectors, UV distances and downstream elevation valid at all tiers',()=>{
 for(const q of ['Low','Medium','High']){
 const m=sanctuaryWaterMeshes(valley,q);
 for(const r of [...m.feeder,m.inlet,m.waterfall,m.outlet]){
 assert.ok(r.positions.every(Number.isFinite)&&r.indices.every(i=>i<r.positions.length/3));
 assert.equal(r.uvs.length,r.positions.length/3*2);
 for(let j=0;j<r.flow.length;j+=2)assert.ok(near(Math.hypot(r.flow[j],r.flow[j+1]),1));
 for(let i=1;i<r.rows;i++){assert.ok(midpoint(r,i)[1]<=midpoint(r,i-1)[1]+1e-5);assert.ok(r.uvs[i*r.stride*2+1]>r.uvs[(i-1)*r.stride*2+1]);}
 }
 }
});
test('simple horizontal ribbon has upward face orientation',()=>{
 const r=buildWaterRibbon({id:'straight',width:2,points:[{x:0,y:0,z:0},{x:0,y:0,z:4}]},{step:2,across:2});
 const [a,b,c]=r.indices,p=r.positions;const ux=p[b*3]-p[a*3],uz=p[b*3+2]-p[a*3+2],vx=p[c*3]-p[a*3],vz=p[c*3+2]-p[a*3+2];assert.ok(uz*vx-ux*vz>0);
});
