import test from 'node:test';import assert from 'node:assert/strict';
import {sakuraArchitecture,sakuraBlossomGeometry,sakuraCanopyBlossom,partitionSakuraFlowers} from '../3d-lab/sakura-architecture.mjs';
test('all flower sites retained with bounded close-detail budget',()=>{
 const a=sakuraArchitecture({quality:'High'}),q=partitionSakuraFlowers(a.flowers);
 assert.equal(q.near.length,160);assert.equal(q.near.length+q.canopy.length,a.flowers.length);
 assert.equal(new Set([...q.near,...q.canopy]).size,a.flowers.length);
 assert.ok(Math.max(...q.near.map(f=>f.position[1]))<=Math.min(...q.canopy.map(f=>f.position[1])));
});
test('economical canopy geometry has 40 nondegenerate upward triangles and reduces triangle count',()=>{
 const g=sakuraCanopyBlossom(),p=g.positions,full=sakuraBlossomGeometry('near'),a=sakuraArchitecture({quality:'High'}),q=partitionSakuraFlowers(a.flowers);
 assert.equal(g.indices.length/3,40);
 for(let i=0;i<g.indices.length;i+=3){const [a,b,c]=g.indices.slice(i,i+3);const x=p[3*b]-p[3*a],z=p[3*b+2]-p[3*a+2],u=p[3*c]-p[3*a],v=p[3*c+2]-p[3*a+2];assert.ok(z*u-x*v>1e-8);}
 const baseline=a.flowers.length*full.indices.length/3,newCount=(q.near.length*full.indices.length+q.canopy.length*g.indices.length)/3;
 assert.ok(newCount<baseline*.2);
});
