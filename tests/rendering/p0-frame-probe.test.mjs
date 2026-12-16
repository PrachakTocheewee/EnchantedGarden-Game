import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameProbe } from '../../src/rendering/p0-frame-probe.mjs';

test('phase boundary interval belongs to the phase of the rendered frame', () => {
  const probe = createFrameProbe();
  probe.sample(0, false);
  probe.sample(20, false);
  probe.sample(40, true);
  probe.sample(140, true);
  probe.sample(156, false);
  const report = probe.report();
  assert.equal(report.normal.samples, 2);
  assert.equal(report.normal.medianMs, 16);
  assert.equal(report.morph.samples, 2);
  assert.equal(report.morph.medianMs, 20);
  assert.equal(report.morph.worstMs, 100);
});

test('host RAF elapsed time records the first frame and overrides timestamp delta', () => {
  const probe = createFrameProbe();
  probe.sample(1000, true, 112);
  probe.sample(1016, true, 33.4);
  assert.equal(probe.report().morph.samples, 2);
  assert.equal(probe.report().morph.medianMs, 33.4);
  assert.equal(probe.report().morph.worstMs, 112);
});

test('ring retains the most recent intervals', () => {
  const probe = createFrameProbe(2);
  [0, 10, 30, 60].forEach(timestamp => probe.sample(timestamp));
  assert.equal(probe.report().normal.samples, 2);
  assert.equal(probe.report().normal.medianMs, 20);
  assert.equal(probe.report().normal.p99Ms, 30);
});

test('reset excludes background gap', () => {
  const probe = createFrameProbe();
  probe.sample(0);
  probe.resetClock();
  probe.sample(5000);
  probe.sample(5016);
  assert.equal(probe.report().normal.worstMs, 16);
});

test('empty and invalid input', () => {
  const probe = createFrameProbe();
  assert.equal(probe.report().morph.p95Ms, null);
  assert.throws(() => probe.sample(NaN));
  assert.throws(() => probe.sample(1, false, -1));
  assert.throws(() => createFrameProbe(0));
});
