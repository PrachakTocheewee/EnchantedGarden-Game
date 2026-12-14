import test from 'node:test';import assert from 'node:assert/strict';
import {createPondCaptureBudget,withExistingShadows,createShadowBudget} from '../patches/v36/water-render-budget.js';
const matrix=()=>Array.from({length:16},(_,i)=>i%5===0?1:0);
function harness(quality='High'){
 let now=0;const p=matrix(),m=matrix(),b=createPondCaptureBudget(quality,{clock:()=>now});
 return {p,m,b,step(dt=16,force=false,morph=false){now+=dt;return b.consume(p,m,force,morph);}};
}
test('normal cadence unchanged at all quality levels',()=>{
 for(const [q,stride] of [['High',1],['Medium',2],['Low',3]]){const h=harness(q);for(let i=0;i<12;i++)assert.equal(h.step(),i%stride===0);}
});
test('fast morph captures every frame and slow morph reuses at most one',()=>{
 const h=harness();for(let i=0;i<20;i++)assert.equal(h.step(16,false,true),true);
 const draws=[];for(let i=0;i<12;i++)draws.push(h.step(70,false,true));
 assert.ok(draws.includes(false));assert.ok(draws.every((v,i)=>v||i===0||draws[i-1]));
 assert.equal(h.step(110,false,true),true);
});
test('camera motion, force, invalidation and morph edges override reuse',()=>{
 const h=harness('Low');h.step(70);h.step(70,false,true);h.step(70,false,true);
 h.m[12]=.005;assert.equal(h.step(70,false,true),true);
 h.b.invalidate();assert.equal(h.step(70,false,true),true);
 assert.equal(h.step(70,true,true),true);assert.equal(h.step(70,false,false),true);
});
test('pressure clears after eight fast frames and long pause resets it',()=>{
 const h=harness();for(let i=0;i<6;i++)h.step(70,false,true);
 for(let i=0;i<8;i++)h.step(16,false,true);assert.equal(h.step(16,false,true),true);assert.equal(h.step(16,false,true),true);
 for(let i=0;i<6;i++)h.step(70,false,true);assert.equal(h.step(500,false,true),true);
});
test('water shadow reuse restores state even when capture throws',()=>{
 const r={shadowMap:{autoUpdate:true,needsUpdate:true}};assert.throws(()=>withExistingShadows(r,()=>{assert.equal(r.shadowMap.autoUpdate,false);throw Error('capture');}));assert.deepEqual(r.shadowMap,{autoUpdate:true,needsUpdate:true});
 const b=createShadowBudget();assert.equal(b.consume(0,{playing:true}),true);assert.equal(b.consume(10,{playing:true}),false);b.invalidate();assert.equal(b.consume(11,{playing:true}),true);
});
