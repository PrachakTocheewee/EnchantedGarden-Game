import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const u=new URL('../dist/ornate-dragon-gate.js',import.meta.url);let s=await readFile(u,'utf8');
const old='Math.pow(1-u,1.7)';assert.ok(s.includes(old));s=s.replace(old,'Math.pow(Math.max(0,1-u),1.7)');
await writeFile(u,s);
