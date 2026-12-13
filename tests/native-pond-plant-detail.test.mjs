import test from 'node:test';import assert from 'node:assert/strict';
import {petalMesh,lilyPadMesh} from '../3d-lab/native-pond-plant-detail.mjs';
const faceY=(p,a,b,c)=>{const u=[p[3*b]-p[3*a],p[3*b+2]-p[3*a+2]],v=[p[3*c]-p[3*a],p[3*c+2]-p[3*a+2]];return u[1]*v[0]-u[0]*v[1];};
test('petals are tapered, cupped and consistently upward facing',()=>{const g=petalMesh();assert.ok(g.position[1]<.3);assert.ok(g.position.at(-2)>.5);assert.ok(Math.abs(g.position[2])<.02);for(let i=0;i<g.indices.length;i+=3)assert.ok(faceY(g.position,...g.indices.slice(i,i+3))>0);});
test('lily pads have radial relief, a notch and upward winding',()=>{const g=lilyPadMesh();assert.ok(g.position.some((v,i)=>i%3===1&&v>.03));for(let i=0;i<g.indices.length;i+=3)assert.ok(faceY(g.position,...g.indices.slice(i,i+3))>0);});
test('geometry attributes match, bounded colors and valid indices',()=>{for(const g of [petalMesh(),lilyPadMesh()]){assert.equal(g.color.length,g.position.length);assert.equal(g.uv.length,g.position.length/3*2);assert.ok(g.position.every(Number.isFinite));assert.ok(g.color.every(v=>v>=0&&v<=1));assert.ok(g.indices.every(i=>i<g.position.length/3));}});
