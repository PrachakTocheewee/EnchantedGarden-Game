import test from 'node:test';import assert from 'node:assert/strict';
import {guardianScales,carvedScaleGeometry,guardianHeadRelief} from '../3d-lab/gate-guardian-detail.mjs';
const spine=[[0,0,0],[0,3,0],[2,6,0],[4,9,1]];
test('quality budgets bounded and frames orthogonal',()=>{for(const [quality,n] of [['Low',144],['Medium',432],['High',1024]]){const a=guardianScales({spine,quality});assert.equal(a.length,n);for(const s of a){assert.ok(s.position.every(Number.isFinite));assert.ok(Math.abs(s.axis.reduce((v,x,i)=>v+x*s.normal[i],0))<1e-6);assert.ok(s.width>0&&s.length>0&&s.relief>0);}}});
test('carved geometry indexes valid',()=>{const a=carvedScaleGeometry();assert.ok(a.indices.every(i=>i<a.positions.length/3));assert.ok(a.positions.every(Number.isFinite));});
test('paired head ornaments stay mirrored',()=>{const a=guardianHeadRelief({origin:[0,0,0],forward:[0,0,1],up:[0,1,0],headLength:2});assert.equal(a.length,16);for(let i=0;i<8;i++){const l=a[i],r=a[i+8];assert.equal(l.name,r.name);assert.ok(l.points.every((p,j)=>Math.abs(p[0]+r.points[j][0])<1e-7&&p[1]===r.points[j][1]&&p[2]===r.points[j][2]));}});
