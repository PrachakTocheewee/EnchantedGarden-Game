import test from 'node:test';
import assert from 'node:assert/strict';
import {createEntrance} from '../src/3d-lab/entrance-state.mjs';
import {createLiveFrameLoop} from '../src/3d-lab/live-frame-loop.mjs';
import {createPerformanceReview} from '../src/3d-lab/performance-review.mjs';
import {markAnimal,reactAnimal,reactionPulse,findAnimal,visibleInTree} from '../src/3d-lab/animal-reaction.js';
import {bundleAssets} from '../src/3d-lab/bundle-assets.mjs';

test('entrance waits for assets or grace period and settles once',()=>{
 const e=createEntrance({assetGraceMs:100});
 assert.equal(e.frame(0),false); assert.equal(e.frame(50),false);
 assert.equal(e.frame(101),true); assert.equal(e.frame(102,{assetsReady:true}),false); assert.equal(e.settled,true);
});
test('entrance respects reduced motion and cancellation',()=>{
 const a=createEntrance({reducedMotion:true}); assert.equal(a.frame(0),false); assert.equal(a.settled,true);
 const b=createEntrance(); b.cancel(); assert.equal(b.frame(0,{assetsReady:true}),false);
});
test('frame loop reschedules, stops and recovers from a thrown frame',()=>{
 const queue=new Map(); let next=1,cancelled=[],faults=0,calls=0,throwOnce=true;
 const loop=createLiveFrameLoop({request:fn=>{const id=next++;queue.set(id,fn);return id;},cancel:id=>{cancelled.push(id);queue.delete(id);},frame:()=>{calls++;if(throwOnce){throwOnce=false;throw Error('frame fault');}},onFault:()=>faults++});
 loop.start(); let [id,fn]=queue.entries().next().value;queue.delete(id);fn(0);
 assert.equal(faults,1);assert.equal(loop.fault.message,'frame fault');assert.equal(queue.size,0);
 loop.retry();[id,fn]=queue.entries().next().value;queue.delete(id);fn(16);
 assert.equal(calls,2);assert.equal(queue.size,1);loop.stop();assert.equal(queue.size,0);assert.ok(cancelled.length>=1);
});
test('performance review reports frame intervals and resets',()=>{
 const p=createPerformanceReview();assert.equal(p.snapshot(),null);
 [0,16,32,48].forEach(t=>p.record(t));const s=p.snapshot();
 assert.equal(s.samples,3);assert.equal(s.meanMs,16);assert.equal(s.fps,62.5);assert.equal(s.p95Ms,16);
 p.reset();assert.equal(p.snapshot(),null);
});
test('animal reactions are transient, per object and per instance',()=>{
 const root={visible:true,parent:null,userData:{}},child={visible:true,parent:root,userData:{}};
 markAnimal(root,'bird');assert.equal(findAnimal(child),root);assert.equal(reactAnimal(root,10,2),true);
 assert.equal(reactionPulse(root,11,2,2),1);assert.equal(reactionPulse(root,13,2,2),0);
 assert.equal(reactionPulse(root,11,3,2),0);root.visible=false;assert.equal(visibleInTree(child),false);
 assert.equal(reactAnimal({},1),false);
});
test('optional asset flags remain disabled until licensed assets are validated',()=>{
 assert.deepEqual(bundleAssets,{hdri:false,approvedModels:false,realismTrees:false});
});
