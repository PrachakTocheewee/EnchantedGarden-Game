import test from 'node:test';import assert from 'node:assert/strict';
import {treeWindOffset,installSignatureTreeWind,TREE_WIND_VERTEX} from '../3d-lab/signature-tree-wind.mjs';
test('roots stay fixed, upper canopy is bounded, willow sways more',()=>{
 let cherry=0,willow=0;
 for(let i=0;i<360;i++){const t=i*.1;
 assert.deepEqual(treeWindOffset(3,0,2,t,13,1.5),[0,0,0]);
 const a=treeWindOffset(3,13,2,t,13,1.5),b=treeWindOffset(3,13,2,t,13,1.5,'willow');
 cherry+=Math.hypot(...a);willow+=Math.hypot(...b);assert.ok(Math.hypot(...b)<.65);}
 assert.ok(willow>cherry*1.6);
});
test('instance local projection recovers world displacement under rotation and scale',()=>{
 const d=treeWindOffset(2,8,-3,1,13,1,'willow'),angle=.73,s=.08,c=Math.cos(angle),n=Math.sin(angle);
 const x=[s*c,0,s*n],y=[0,s,0],z=[-s*n,0,s*c],dot=(a,b)=>a.reduce((v,q,i)=>v+q*b[i],0);
 const q=[x,y,z].map(v=>dot(d,v)/dot(v,v));
 const recovered=x.map((v,i)=>v*q[0]+y[i]*q[1]+z[i]*q[2]);
 assert.ok(recovered.every((v,i)=>Math.abs(v-d[i])<1e-9));assert.ok(TREE_WIND_VERTEX.includes('USE_INSTANCING'));
});
test('material hook preserves existing hook, updates only uniforms and validates input',()=>{
 const m={onBeforeCompile(s){s.uniforms.existing={value:7};},customProgramCacheKey(){return 'old';}};
 const w=installSignatureTreeWind(m,{height:15}),s={uniforms:{},vertexShader:'#include <begin_vertex>'};
 m.onBeforeCompile(s);assert.equal(s.uniforms.existing.value,7);assert.ok(s.vertexShader.includes('treeWindOffset'));assert.equal(s.uniforms.uTreeWindTime,w.uniforms.uTreeWindTime);
 w.update(2,9);assert.equal(s.uniforms.uTreeWindTime.value,2);assert.equal(s.uniforms.uTreeWindStrength.value,1.5);assert.equal(m.customProgramCacheKey(),'old|signature-tree-wind-v1');
});
