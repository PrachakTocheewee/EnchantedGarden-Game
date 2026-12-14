import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CASCADE_ROCK_HELPER,patchCascadeRenderer} from '../tools/v36-cascade-patch.mjs';
const build=new Function(CASCADE_ROCK_HELPER+'\nreturn createCascadeRockBatch;')();
const vector=()=>({v:[],set(...v){this.v=v}});
class Dummy{position=vector();scale=vector();rotation=vector();updateMatrix(){this.matrix=[...this.position.v,...this.scale.v,...this.rotation.v];}}
class Batch{constructor(g,m,n){Object.assign(this,{g,m,n,rows:[],instanceMatrix:{}})}setMatrixAt(i,m){this.rows[i]=m.slice()}computeBoundingSphere(){this.sphere=true}computeBoundingBox(){this.box=true}}
test('all transforms and seeded random draws retained, with spatial batches',()=>{
 let calls=0;const g={},m={},group={children:[],add(x){this.children.push(x)}},b=build({Object3D:Dummy,InstancedMesh:Batch},group,g,m,()=>++calls/200);
 const expected=[];for(let i=0;i<144;i++){const x=-54+i*.4,y=i*.01,z=1+(i%2),s=.3+i*.001;b.add(x,y,z,s,.5,.9);expected.push([x,y,z,s,.5,.9,0,(i+1)/200*6.28,0]);}
 const batches=b.finish();assert.equal(calls,144);assert.ok(batches.length<12);assert.equal(batches.reduce((s,b)=>s+b.n,0),144);
 assert.deepEqual(batches.flatMap(b=>b.rows).sort((a,b)=>a[0]-b[0]),expected);assert.ok(batches.every(b=>b.g===g&&b.m===m&&b.sphere&&b.box&&b.castShadow&&b.receiveShadow));assert.deepEqual(group.children,batches);
});
test('empty batch creates no mesh',()=>{const b=build({Object3D:Dummy,InstancedMesh:Batch},{add(){throw Error('unexpected')}},{},{},()=>0);assert.deepEqual(b.finish(),[])});
test('unknown source refuses to patch',()=>assert.throws(()=>patchCascadeRenderer(''),/Expected one/));
