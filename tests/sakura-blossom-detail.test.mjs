import test from 'node:test';import assert from 'node:assert/strict';
import {sakuraBlossomGeometry} from '../3d-lab/sakura-architecture.mjs';
test('cupped five-petal blossom has consistent upward faces and finite colors',()=>{
 for(const lod of ['near','far']){
 const g=sakuraBlossomGeometry(lod),p=g.positions;
 assert.equal(g.colors.length,p.length);assert.ok(p.every(Number.isFinite));assert.ok(g.colors.every(v=>v>=0&&v<=1));
 for(let i=0;i<g.indices.length;i+=3){const [a,b,c]=g.indices.slice(i,i+3);const x=p[3*b]-p[3*a],z=p[3*b+2]-p[3*a+2],u=p[3*c]-p[3*a],v=p[3*c+2]-p[3*a+2];assert.ok(z*u-x*v>1e-9);}
 }
 assert.ok(sakuraBlossomGeometry('near').indices.length>sakuraBlossomGeometry('far').indices.length);
});
