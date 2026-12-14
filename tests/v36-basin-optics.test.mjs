import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';import {spawnSync} from 'node:child_process';
import {basinDepthTint,patchBasinOptics,patchKoiShadows,stageBasinOptics} from '../tools/stage-v36-basin-optics.mjs';
const root=process.env.V36_SOURCE_ROOT,sourceTest={skip:!root?'Set V36_SOURCE_ROOT to verified source':false};
const digest=s=>createHash('sha1').update(s).digest('hex');
const get=(p,sha)=>{const s=readFileSync(resolve(root,'3d-lab',p),'utf8');assert.equal(digest(s),sha);return s;};
test('tint stays bounded, monotonic and preferentially attenuates red over 3001 depth samples',()=>{let last=basinDepthTint(0);assert.deepEqual(last,[.98,1,.95]);for(let i=1;i<=3000;i++){const next=basinDepthTint(i/1000);assert.ok(next.every((v,k)=>v>0&&v<=last[k]));assert.ok(next[0]/.98<=next[1]&&next[1]<=next[2]/.95);last=next;}assert.deepEqual(basinDepthTint(5),last);assert.deepEqual(basinDepthTint(-1),basinDepthTint(0));});
test('basin geometry generated from exact V36 source preserves positions, indices and UVs in all tiers',sourceTest,()=>{
 const source=get('pond-basin.js','b2d2a009e6687ce94a5bdc291bef9618cd8469f3');
 const profile=get('forest-water-profile.js','470db3d4a4cca1592a715a54ee5c7b6628f83c6b');
 const {pondBedY,pondDepth}=new Function(profile.replaceAll(/export\s+/g,'')+'\nreturn {pondBedY,pondDepth}')();
 class Geo{attributes={};setAttribute(k,v){this.attributes[k]=v;}setIndex(v){this.index=v;}computeVertexNormals(){}}
 class Attr{constructor(v,n){this.array=Float32Array.from(v);this.itemSize=n;}}
 const T={BufferGeometry:Geo,Float32BufferAttribute:Attr};
 const build=s=>new Function('T','pondBedY','pondDepth',s.replace(/^import .*;\s*$/gm,'').replaceAll(/export\s+/g,'')+'\nreturn pondBasinGeometry')(T,pondBedY,pondDepth);
 for(const q of ['Low','Medium','High']){const p=[0,-1,9.2,6],a=build(source)(p,q),b=build(patchBasinOptics(source))(p,q);assert.deepEqual(a.attributes.position.array,b.attributes.position.array);assert.deepEqual(a.attributes.uv.array,b.attributes.uv.array);assert.deepEqual(a.index,b.index);const col=b.attributes.color.array;assert.deepEqual(Array.from(col.slice(0,3)),Array.from(Float32Array.from(basinDepthTint(3))));assert.ok(col.every(x=>x>0&&x<=1));}
});
test('normal koi and replacement cast shadows only above Low tier; morph body disabled',sourceTest,()=>{const s=get('realistic-water.js','a1d6f37eba7f73c8a51dc4f9b6199d5f7f5a2b22'),p=patchKoiShadows(s);assert.ok(p.includes("body.castShadow=quality!=='Low'&&!pose;"));assert.ok(p.includes("copy.castShadow=quality!=='Low';"));const expr=p.match(/body\.castShadow=(quality!=='Low'&&!pose);/)[1];const fn=new Function('quality','pose','return '+expr);for(const quality of ['Low','Medium','High'])for(const pose of [null,{}])assert.equal(fn(quality,pose),quality!=='Low'&&!pose);assert.throws(()=>patchKoiShadows(p),/unique/);const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:p,encoding:'utf8'});assert.equal(result.status,0,result.stderr);});
test('exact-source staging preserves backup and rejects reapplication',sourceTest,t=>{const dir=mkdtempSync(join(tmpdir(),'basin-optics-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));mkdirSync(join(dir,'3d-lab'));const p=join(dir,'3d-lab/pond-basin.js');copyFileSync(resolve(root,'3d-lab/pond-basin.js'),p);const orig=readFileSync(p,'utf8');assert.equal(stageBasinOptics(dir,{apply:true}).applied,true);assert.equal(readFileSync(p+'.v36-original','utf8'),orig);assert.equal(readFileSync(p,'utf8'),patchBasinOptics(orig));assert.throws(()=>stageBasinOptics(dir,{apply:true}),/Not exact/);});
