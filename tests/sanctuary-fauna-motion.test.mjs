import test from 'node:test';import assert from 'node:assert/strict';
import {faunaProfiles,faunaAnchors,faunaPose,createFaunaMotion} from '../3d-lab/sanctuary-fauna-motion.mjs';
import {valley,pondDepth,pondRadius} from '../3d-lab/valley-600-layout.mjs';
import {inDragonClearance} from '../3d-lab/central-pond-geometry.mjs';
test('all eight species placed deterministically with expected counts',()=>{
 const a=faunaAnchors(),b=faunaAnchors();assert.deepEqual(a,b);
 for(const [species,p] of Object.entries(faunaProfiles))assert.equal(a.filter(q=>q.species===species).length,p.count);
 assert.equal(new Set(a.map(q=>q.id)).size,a.length);
});
test('six hundred seconds of motion preserves water and dragon clearance',()=>{
 const m=createFaunaMotion(),first=m.poses[0];
 for(let t=0;t<=600;t+=.5){assert.equal(m.update(t),m.poses);assert.equal(m.poses[0],first);
 for(const p of m.poses){assert.ok(pondRadius(p.x,p.z)<1);assert.ok(!inDragonClearance(p.x,p.z));assert.ok(p.y<0&&p.y>-pondDepth(p.x,p.z));assert.ok(Object.values(p).every(Number.isFinite));}}
});
test('species-specific animation values and reusable pose output',()=>{
 const a=faunaAnchors(),get=s=>a.find(q=>q.species===s),out={};
 assert.equal(faunaPose(get('turtle'),1,valley,out),out);assert.ok(Math.abs(out.leftLimb)>0);assert.equal(out.tail,0);
 assert.ok(Math.abs(faunaPose(get('medaka'),1).tail)>0);
 assert.ok(faunaPose(get('freshwater-crab'),1).claw>0);
 assert.ok(Math.abs(faunaPose(get('freshwater-shrimp'),1).antenna)>0);
 assert.equal(faunaPose(get('snail'),1).leftLimb,0);
});
