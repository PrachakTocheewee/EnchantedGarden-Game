import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createGpuProbe,readRenderCounters} from '../../src/rendering/p0-gpu-probe.mjs';
function fake(){let ready=false,disjoint=false,deleted=0;return {QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,getExtension:()=>({TIME_ELAPSED_EXT:3,GPU_DISJOINT_EXT:4}),isContextLost:()=>false,createQuery:()=>({}),beginQuery(){},endQuery(){},deleteQuery(){deleted++},getParameter:()=>disjoint,getQueryParameter:(q,k)=>k===1?ready:12000000,ready(){ready=true},disjoint(){disjoint=true},deleted:()=>deleted};}
test('nonblocking bounded queue and phase attribution',()=>{const gl=fake(),p=createGpuProbe(gl,1),out=[];assert.equal(p.begin('morph'),true);p.end();assert.equal(p.begin(),false);p.poll((...x)=>out.push(x));assert.deepEqual(out,[]);gl.ready();p.poll((...x)=>out.push(x));assert.deepEqual(out,[['morph',12]]);assert.equal(gl.deleted(),1);});
test('disjoint invalidates pending samples',()=>{const gl=fake(),p=createGpuProbe(gl);p.begin();p.end();gl.disjoint();p.poll(()=>assert.fail());assert.equal(gl.deleted(),1);});
test('unsupported fallback',()=>{const p=createGpuProbe({getExtension:()=>null});assert.equal(p.supported,false);assert.equal(p.begin(),false);p.poll(()=>assert.fail());p.dispose();});
test('renderer counters are counts not VRAM',()=>{assert.equal(readRenderCounters({info:{render:{calls:42},memory:{textures:7}}}).calls,42);});
