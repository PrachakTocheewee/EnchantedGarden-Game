import test from 'node:test';import assert from 'node:assert/strict';
import {valley} from '../3d-lab/valley-600-layout.mjs';
import {shoreDistance,shoreMaterial,shoreBlendTile} from '../3d-lab/shore-material-blend.mjs';
test('signed shoreline distance matches approved pond axes',()=>{
 const p=valley.pond;assert.equal(shoreDistance(p.x+p.rx,p.z),0);assert.equal(shoreDistance(p.x,p.z+p.rz),0);
 assert.ok(shoreDistance(p.x,p.z)<0&&shoreDistance(p.x+p.rx+10,p.z)>0);
});
test('wet underwater to dry forest; normalized bounded material weights',()=>{
 const p=valley.pond;assert.ok(shoreMaterial(p.x,p.z).wetness===1);assert.ok(shoreMaterial(p.x+p.rx+12,p.z).wetness===0);
 for(let x=-160;x<=160;x+=4)for(let z=-80;z<=140;z+=4){const s=shoreMaterial(x,z),w=Object.values(s.weights);assert.ok(w.every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert.ok(Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-9);assert.ok(s.roughness>=.38&&s.roughness<=.84);}
});
test('adjacent tiles share identical material and wetness samples',()=>{
 const a=shoreBlendTile({x0:80,z0:0,resolution:17}),b=shoreBlendTile({x0:112,z0:0,resolution:17});
 for(let z=0;z<17;z++){const i=z*17+16,j=z*17;assert.equal(a.wet[i],b.wet[j]);for(let k=0;k<4;k++)assert.equal(a.blend[i*4+k],b.blend[j*4+k]);}
});
