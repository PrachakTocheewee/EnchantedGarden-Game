import test from 'node:test';
import assert from 'node:assert/strict';
import { FrameProfiler, FrameWorkQueue } from '../../src/graphics/performance/frame-profiler.mjs';

test('records frame distribution, phase costs and renderer counters', () => {
  let t = 0;
  const profiler = new FrameProfiler({ now: () => t, windowSize: 16 });
  for (let i = 1; i <= 10; i++) {
    const frame = profiler.beginFrame();
    t += i;
    profiler.measure(frame, 'shadow', () => { t += 2; });
    t += i;
    profiler.endFrame(frame, { render: { calls: 18, triangles: 42000, geometries: 12, textures: 9 } });
  }
  const report = profiler.snapshot();
  assert.equal(report.sampleCount, 10);
  assert.equal(report.frameMs.median, 12);
  assert.equal(report.frameMs.p95, 20);
  assert.equal(report.frameMs.worst, 22);
  assert.equal(report.phaseTotalsMs.shadow, 20);
  assert.equal(report.drawCalls, 18);
  assert.equal(report.triangles, 42000);
  assert.equal(report.fpsFromMedian, 1000 / 12);
});

test('transient marker is visible during frames and closes with duration', () => {
  let t = 10;
  const profiler = new FrameProfiler({ now: () => t });
  const token = profiler.beginTransient('dragon-morph');
  const frame = profiler.beginFrame();
  t += 45;
  assert.deepEqual(profiler.endFrame(frame).transient, ['dragon-morph']);
  assert.deepEqual(profiler.endTransient(token), { name: 'dragon-morph', durationMs: 45 });
  assert.deepEqual(profiler.snapshot().activeTransients, []);
});

test('rejects invalid frame lifecycle and unknown transient tokens', () => {
  const profiler = new FrameProfiler({ now: () => 0 });
  const frame = profiler.beginFrame();
  profiler.endFrame(frame);
  assert.throws(() => profiler.endFrame(frame), /not active/);
  assert.throws(() => profiler.endTransient(999), /unknown/);
});

test('background work is staggered and can be paused during critical morph', () => {
  let t = 0;
  const queue = new FrameWorkQueue({ now: () => t, budgetMs: 2, maxJobsPerFrame: 2 });
  const order = [];
  for (let i = 0; i < 5; i++) queue.enqueue(() => { order.push(i); t += 1; }, 'job-' + i);
  queue.setPaused(true);
  assert.equal(queue.flushFrame().remaining, 5);
  queue.setPaused(false);
  assert.deepEqual(queue.flushFrame().ran, ['job-0', 'job-1']);
  assert.deepEqual(queue.flushFrame().ran, ['job-2', 'job-3']);
  assert.deepEqual(queue.flushFrame().ran, ['job-4']);
  assert.deepEqual(order, [0, 1, 2, 3, 4]);
  assert.equal(queue.flushFrame().remaining, 0);
});
