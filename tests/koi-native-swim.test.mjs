import test from 'node:test';import assert from 'node:assert/strict';
import {createKoiSwim,koiArticulation,fillKoiWake} from '../3d-lab/koi-native-swim.mjs';
import {pondDepth,pondRadius} from '../3d-lab/valley-600-layout.mjs';
test('12 koi remain underwater and inside deep habitat throughout ten minutes',()=>{
 const s=createKoiSwim();assert.equal(s.fish.length,12);
 for(let i=0;i<36000;i++){s.update(1/60);if(i%60)continue;
 for(const f of s.fish){
 assert.ok(pondRadius(f.x,f.z)<.85,'shore '+i+' '+f.id);
 assert.ok(f.y<-.13&&f.y>-pondDepth(f.x,f.z),'depth '+i+' '+f.id);
 assert.ok(f.speed>.1&&f.speed<.6,'speed '+i+' '+f.speed);
 assert.ok(Math.abs(f.turn)<=.80001,'turn '+i);}}
});
test('fixed stepping reproduces equal motion at 30 and 60 fps',()=>{
 const a=createKoiSwim(),b=createKoiSwim();for(let i=0;i<600;i++)a.update(1/30);for(let i=0;i<1200;i++)b.update(1/60);
 assert.deepEqual(a.fish,b.fish);
});
test('morph ownership freezes motion and suppresses wakes; head stays stable',()=>{
 const s=createKoiSwim(),f=s.fish[0];s.setOwned(f.id,false);const before=JSON.stringify(f);s.update(.2);assert.equal(JSON.stringify(f),before);
 const q=koiArticulation(f,0,{});assert.equal(Math.abs(q.yaw),0);assert.equal(Math.abs(q.lateral),0);
 for(const f of s.fish)s.setOwned(f.id,false);const out=new Float32Array(16);out.fill(1);assert.equal(fillKoiWake(s.fish,0,0,out),out);assert.ok(out.every(x=>x===0));
 s.setOwned(0,true);f.y=-.3;fillKoiWake(s.fish,f.x,f.z,out);assert.ok(out[3]>0&&out[3]<=1);assert.ok(out.slice(4).every(v=>v===0));
});
