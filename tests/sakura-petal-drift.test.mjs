import test from 'node:test';import assert from 'node:assert/strict';
import {createSakuraPetals,petalBudgets} from '../3d-lab/sakura-petal-drift.mjs';
import {valley,pondRadius,terrainHeight} from '../3d-lab/valley-600-layout.mjs';
import {inDragonClearance} from '../3d-lab/central-pond-geometry.mjs';
const pair=[{position:[-45,0,-42],architecture:{flowers:[{position:[0,7,0],radius:.023,tint:.94}]}},{position:[45,0,-42],architecture:{flowers:[{position:[0,8,0],radius:.022,tint:.98}]}}];
test('fixed pool and deterministic motion at two update rates',()=>{
 const a=createSakuraPetals(pair,{quality:'Low'}),b=createSakuraPetals(pair,{quality:'Low'});
 const first=a.pool[0];assert.equal(a.pool.length,petalBudgets.Low);
 for(let i=0;i<1800;i++)a.update(1/30);for(let i=0;i<3600;i++)b.update(1/60);
 assert.deepEqual(a.pool,b.pool);assert.equal(a.pool[0],first);
});
test('petals fall, drift on water and stay out of dragon route',()=>{
 const a=createSakuraPetals(pair,{quality:'High'});let air=false,water=false;
 for(let i=0;i<7200;i++){
  a.update(1/30);for(const p of a.pool){if(!p.visible)continue;
   assert.ok(!inDragonClearance(p.x,p.z));assert.ok(Number.isFinite(p.y));assert.ok(p.size<.03);
   if(p.mode===1)air=true;
   if(p.mode===2){water=true;assert.ok(pondRadius(p.x,p.z)<1);assert.equal(p.y,.008);}
   if(p.mode===3)assert.ok(p.y>=p.ground);
  }
 }
 assert.ok(air&&water);
});
test('morph suppresses new petals and pool never grows',()=>{
 const a=createSakuraPetals(pair,{quality:'Medium'});for(let i=0;i<1800;i++)a.update(1/30,{morph:true});
 assert.ok(a.pool.every(p=>!p.visible));assert.equal(a.pool.length,64);
});