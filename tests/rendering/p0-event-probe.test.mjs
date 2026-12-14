import test from 'node:test';
import assert from 'node:assert/strict';
import { createEventProbe } from '../../src/rendering/p0-event-probe.mjs';

test('event probe aggregates durations and retains only bounded recent events', () => {
  const probe = createEventProbe({ capacity: 3, now: () => 0 });
  const a = probe.begin('shaderCompile', { variant: 'morph' }, 10);
  assert.equal(probe.end(a, 14), true);
  const b = probe.begin('shaderCompile', null, 20);
  probe.end(b, 29);
  probe.mark('textureUpload', { bytes: 4096 }, 30);
  const report = probe.report();
  assert.equal(report.totalEvents, 3);
  assert.equal(report.retainedEvents, 3);
  assert.equal(report.durations.shaderCompile.samples, 2);
  assert.equal(report.durations.shaderCompile.medianMs, 4);
  assert.equal(report.durations.shaderCompile.p95Ms, 9);
  assert.equal(report.recent[2].name, 'textureUpload');
});

test('event probe handles missing tokens, invalid timestamps and clearing', () => {
  const probe = createEventProbe({ now: () => 1 });
  assert.equal(probe.end(999), false);
  const token = probe.begin('morph', null, 5);
  assert.throws(() => probe.end(token, 4), /precedes/);
  assert.equal(probe.report().openEvents, 1);
  assert.throws(() => probe.mark('bad', null, NaN), /timestamp/);
  probe.clear();
  assert.equal(probe.report().totalEvents, 0);
  assert.equal(probe.report().openEvents, 0);
});
