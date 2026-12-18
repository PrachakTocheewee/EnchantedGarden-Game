import test from 'node:test';
import assert from 'node:assert/strict';
import { FrameProfiler, FrameWorkQueue } from '../../src/graphics/performance/frame-profiler.mjs';
import { createExistingProfilerAdapter } from '../../src/rendering/p0-existing-profiler-adapter.mjs';

function fixture() {
  let clock = 0;
  const now = () => clock;
  const profiler = new FrameProfiler({ now });
  const workQueue = new FrameWorkQueue({ now, budgetMs: 2, maxJobsPerFrame: 1 });
  const renderer = { info: { render: { calls: 4, triangles: 900 } } };
  const adapter = createExistingProfilerAdapter({ profiler, workQueue, renderer, targetFrameMs: 33.333 });
  return { adapter, profiler, workQueue, renderer, advance(ms) { clock += ms; } };
}

test('uses the existing profiler and records the full frame including background slice', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; f.advance(1); }, 'texture-decode');
  const result = f.adapter.renderFrame({
    render() { f.advance(10); return 'drawn'; },
    frameElapsedMs: 20,
    hostMetrics: { gpuMs: 4 }
  });
  assert.equal(result, 'drawn');
  assert.equal(jobs, 1);
  assert.equal(f.adapter.lastSample.phases.render, 10);
  assert.equal(f.adapter.lastSample.phases.background, 1);
  assert.equal(f.adapter.lastSample.gpuMs, 4);
  assert.equal(f.adapter.snapshot().frameMs.worst, 11);
});

test('skips queued work during morph and keeps transient tagging intact', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; }, 'noncritical-upload');
  const token = f.adapter.beginTransient('dragon-morph');
  f.adapter.renderFrame({ render() { f.advance(16); }, morphActive: true, frameElapsedMs: 16 });
  assert.equal(jobs, 0);
  assert.equal(f.adapter.lastSample.transient[0], 'dragon-morph');
  f.adapter.endTransient(token);
  f.adapter.renderFrame({ render() { f.advance(5); }, morphActive: false, frameElapsedMs: 20 });
  assert.equal(jobs, 1, 'background work resumes after morph when headroom is available');
  assert.equal(f.adapter.lastSample.phases.background, 0);
});

test('skips background work when frame has no measured headroom', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; }, 'decode');
  f.adapter.renderFrame({ render() { f.advance(1); }, frameElapsedMs: 32 });
  assert.equal(jobs, 0);
  assert.equal(f.adapter.lastSample.phases.background, undefined);
});

test('uses a fresh post-render RAF reading instead of stale pre-render headroom', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; }, 'decode');
  f.adapter.renderFrame({
    render() { f.advance(8); },
    // This pre-draw value looks safe, but the completed frame is already over budget.
    frameElapsedMs: 10,
    readFrameElapsedMs: () => 34
  });
  assert.equal(jobs, 0, 'must not add background work to an already over-budget frame');
  assert.equal(f.adapter.lastSample.phases.background, undefined);
});

test('render errors propagate, close the profiler frame and never flush jobs', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; }, 'decode');
  assert.throws(() => f.adapter.renderFrame({
    render() { f.advance(2); throw new Error('draw failed'); },
    frameElapsedMs: 4
  }), /draw failed/);
  assert.equal(jobs, 0);
  assert.equal(f.profiler.active.size, 0);
  assert.equal(f.adapter.snapshot().sampleCount, 1);
});

test('validates inputs and disables use after disposal', () => {
  const f = fixture();
  assert.throws(() => f.adapter.renderFrame({ render: true }), /render callback/);
  assert.throws(() => f.adapter.renderFrame({ render() {}, frameElapsedMs: -1 }), /frameElapsedMs/);
  f.adapter.dispose();
  assert.throws(() => f.adapter.renderFrame({ render() {} }), /disposed/);
  assert.equal(f.workQueue.paused, true);
});


test('reports bounded dragon-morph frame and transient duration distributions', () => {
  const f = fixture();
  const first = f.adapter.beginTransient('dragon-morph');
  f.adapter.renderFrame({ render() { f.advance(40); }, morphActive: true, frameElapsedMs: 40 });
  f.adapter.renderFrame({ render() { f.advance(80); }, morphActive: true, frameElapsedMs: 80 });
  f.advance(20);
  const duration = f.adapter.endTransient(first);
  assert.equal(duration.durationMs, 140);
  const report = f.adapter.snapshot();
  assert.deepEqual(report.morphFrameMs, {
    sampleCount: 2, median: 80, p95: 80, p99: 80, worst: 80
  });
  assert.deepEqual(report.morphDurationMs, {
    sampleCount: 1, median: 140, p95: 140, p99: 140, worst: 140
  });
});
