import test from 'node:test';import assert from 'node:assert/strict';
import {bettaProfiles} from '../3d-lab/betta-habitat.mjs';
import {nativeBettaAnchors,nativeBettaPose,nativeBettaProfiles} from '../3d-lab/native-betta-habitat.mjs';
const pond={x:0,z:-1,rx:9.2,rz:6,level:0};
const radius=(x,z)=>Math.hypot((x-pond.x)/pond.rx,(z-pond.z)/pond.rz);
const depthAt=(x,z)=>1.8*Math.max(0,1-radius(x,z)**2);
const flowAt=()=>0;
const clearanceAt=(x,z)=>Math.abs(x)<1.4&&z<-4;
const anchors=()=>nativeBettaAnchors({pond,depthAt,flowAt,clearanceAt});
test('uses the established sixteen profiles with an 8/8 sex split',()=>{
 assert.equal(nativeBettaProfiles,bettaProfiles);assert.equal(nativeBettaProfiles.length,16);
 assert.equal(nativeBettaProfiles.filter(p=>p.sex==='male').length,8);assert.equal(nativeBettaProfiles.filter(p=>p.sex==='female').length,8);
});
test('places all fish inside the injected pond and outside the channel clearance',()=>{
 const a=anchors();assert.equal(a.length,16);
 for(const f of a){assert.ok(radius(f.x,f.z)<.90);assert.ok(f.depth>=.2&&f.depth<=1);assert.ok(!clearanceAt(f.x,f.z));assert.ok(f.profile.id===f.id);}
 for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)assert.ok(Math.hypot(a[i].x-a[j].x,a[i].z-a[j].z)>=1.05);
});
test('entire local swimming paths remain within depth, bank and flow constraints',()=>{
 for(const [i,f] of anchors().entries())for(let j=0;j<192;j++){
  const p=nativeBettaPose(f,j*40/192),r=radius(p.x,p.z),d=depthAt(p.x,p.z);
  assert.ok(r<.94);assert.ok(d>=.2&&d<=1);assert.ok(Math.abs(flowAt(p.x,p.z))<=.22);assert.ok(!clearanceAt(p.x,p.z));assert.ok(Number.isFinite(p.heading));
 }
});
test('pose reuses output and rejects invalid time',()=>{const a=anchors()[0],out={sentinel:true};assert.equal(nativeBettaPose(a,2,out),out);assert.equal(out.sentinel,true);assert.throws(()=>nativeBettaPose(a,NaN),/invalid time/);});
test('requires real depth, flow and clearance callbacks; rejects unsuitable pond',()=>{
 assert.throws(()=>nativeBettaAnchors({pond,depthAt}),/flowAt and clearanceAt/);
 assert.throws(()=>nativeBettaAnchors({pond,depthAt:()=>0,flowAt,clearanceAt}),/cannot safely fit/);
 assert.throws(()=>nativeBettaAnchors({pond:{...pond,rx:0},depthAt,flowAt,clearanceAt}),/required/);
});

test('anchors and reused species profiles are immutable',()=>{const a=anchors();assert.ok(Object.isFrozen(a));assert.ok(a.every(Object.isFrozen));assert.ok(nativeBettaProfiles.every(Object.isFrozen));assert.ok(nativeBettaProfiles.every(p=>p.bodyLength>=.045&&p.bodyLength<=.061));});
