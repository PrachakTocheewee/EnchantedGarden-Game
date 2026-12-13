import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {stageCombined} from '../tools/stage-v36-combined.mjs';
const digest=s=>createHash('sha1').update(s).digest('hex');
function fixture(t){const root=mkdtempSync(join(tmpdir(),'v36-test-'));t.after(()=>rmSync(root,{recursive:true,force:true}));const src=join(root,'src'),dest=join(root,'dest');mkdirSync(src);writeFileSync(join(src,'package.json'),'{}');return {root,src,dest,manifest:{files:[{path:'package.json',sha1:digest('{}')}]}};}
test('reject nested and existing destinations',t=>{const {src,dest,manifest}=fixture(t);assert.throws(()=>stageCombined(src,join(src,'nested'),{manifest}),/separate/);mkdirSync(dest);assert.throws(()=>stageCombined(src,dest,{manifest}),/already exists/);});
test('reject wrong source digest before writing',t=>{const {src,dest,manifest}=fixture(t);manifest.files[0].sha1=digest('wrong');assert.throws(()=>stageCombined(src,dest,{manifest}),/incomplete/);assert.ok(!existsSync(dest));assert.equal(readFileSync(join(src,'package.json'),'utf8'),'{}');});
test('failed child patch leaves source and destination intact',t=>{const {root,src,dest,manifest}=fixture(t);assert.throws(()=>stageCombined(src,dest,{manifest,allowIncomplete:true}),/Node exited/);assert.ok(!existsSync(dest));assert.deepEqual(readdirSync(root),['src']);assert.equal(readFileSync(join(src,'package.json'),'utf8'),'{}');});
test('reject path traversal in manifest',t=>{const {src,dest,manifest}=fixture(t);manifest.files[0].path='../package.json';assert.throws(()=>stageCombined(src,dest,{manifest}),/Invalid manifest/);assert.ok(!existsSync(dest));});
