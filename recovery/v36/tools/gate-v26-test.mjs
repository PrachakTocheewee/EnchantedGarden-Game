import * as T from 'three';
import assert from 'node:assert/strict';
import {buildOrnateDragonGate} from '../dist/ornate-dragon-gate.js';
import {gateLayout,gateLeap,gateClearance} from '../dist/dragon-gate.mjs';
globalThis.document={createElement(){return {width:0,height:0,getContext(){return {fillRect(){},beginPath(){},moveTo(){},lineTo(){},quadraticCurveTo(){},stroke(){},fill(){},strokeRect(){},fillText(){}}}}}};
for(const quality of ['Low','High']){
const pond=[0,0,8,5],g=gateLayout(pond),parent=new T.Group(),gate=buildOrnateDragonGate(parent,pond,quality);
parent.updateMatrixWorld(true);let count=0,tris=0,head=0;
gate.traverse(o=>{if(o.name.startsWith('Sculpted guardian'))head++;if(!o.isMesh)return;count++;const p=o.geometry.attributes.position;tris+=(o.geometry.index?.count??p.count)/3;assert.ok(p.array.every(Number.isFinite));const b=new T.Box3().setFromObject(o);assert.ok(Number.isFinite(b.min.x+b.max.y+b.max.z));if(b.min.y<2.93&&b.max.y>1.90){assert.ok(b.min.z>=g.z+1.025||b.max.z<=g.z-1.025,'Guardian intrudes into aperture: '+o.name+' '+JSON.stringify([b.min.z-g.z,b.max.z-g.z]));}});
assert.equal(head,2);assert.ok(tris<180000);assert.ok(gateClearance(pond).underside-gateLeap(pond,.65)[1]>.5);
console.log('V26 '+quality+': two sculpted guardians; '+count+' meshes; '+tris+' triangles; finite geometry and preserved leap aperture PASS.');
}
