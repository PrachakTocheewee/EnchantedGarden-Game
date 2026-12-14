import test from 'node:test';import assert from 'node:assert/strict';
import {bettaProfiles} from '../3d-lab/betta-habitat.mjs';
import {bettaAnatomy,deformBetta,smoothBettaSeam} from '../3d-lab/betta-anatomy.mjs';
test('body UV seam duplicates endpoints without wrapping triangles',()=>{
 for(const p of bettaProfiles){const b=bettaAnatomy(p).body,{rings,stride}=b.seam;
 for(let r=0;r<=rings;r++){const a=r*stride,z=a+stride-1;assert.equal(b.uvs[a*2+1],0);assert.equal(b.uvs[z*2+1],1);for(let k=0;k<3;k++)assert.equal(b.positions[a*3+k],b.positions[z*3+k]);}
 for(let i=0;i<rings*(stride-1)*6;i+=3){const v=Array.from(b.indices.slice(i,i+3),j=>b.uvs[j*2+1]);assert.ok(Math.max(...v)-Math.min(...v)<.05);}
 }
});
test('fin roots stay attached and animation uses supplied buffer',()=>{
 for(const p of bettaProfiles){const a=bettaAnatomy(p);for(const [kind,mesh] of Object.entries(a.fins)){
 const out=new Float32Array(mesh.positions.length),base=deformBetta(mesh,p,.5,{phase:.4});
 assert.equal(deformBetta(mesh,p,.5,{fin:true,kind,phase:.4,out}),out);
 for(let i=0;i<out.length;i+=3)if(mesh.uvs[i/3*2+1]===0)for(let j=0;j<3;j++)assert.equal(out[i+j],base[i+j]);
 assert.ok(out.some((x,i)=>x!==base[i]));
 }}
});
test('seam normals match and stay normalized',()=>{
 const n=new Float32Array([1,0,0,0,0,1,0,1,0,1,0,0]);assert.equal(smoothBettaSeam(n,{rings:1,stride:2}),n);
 for(const i of [0,6]){assert.ok(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)<1e-6);for(let j=0;j<3;j++)assert.equal(n[i+j],n[i+j+3]);}
});
