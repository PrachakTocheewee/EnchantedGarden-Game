import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameProbe} from '../../src/rendering/p0-frame-probe.mjs';
test('normal and morph windows separate',()=>{const p=createFrameProbe();p.sample(0);p.sample(20);p.sample(40);p.sample(60,true);p.sample(160,true);assert.equal(p.report().normal.medianMs,20);assert.equal(p.report().morph.worstMs,100);});
test('ring retains recent frames',()=>{const p=createFrameProbe(2);[0,10,30,60].forEach(t=>p.sample(t));assert.equal(p.report().normal.medianMs,20);assert.equal(p.report().normal.p99Ms,30);});
test('reset excludes background gap',()=>{const p=createFrameProbe();p.sample(0);p.resetClock();p.sample(5000);p.sample(5016);assert.equal(p.report().normal.worstMs,16);});
test('empty and invalid input',()=>{const p=createFrameProbe();assert.equal(p.report().morph.p95Ms,null);assert.throws(()=>p.sample(NaN));assert.throws(()=>createFrameProbe(0));});
