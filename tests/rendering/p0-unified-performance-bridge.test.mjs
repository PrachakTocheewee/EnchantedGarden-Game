import test from 'node:test';
import assert from 'node:assert/strict';
import { FrameProfiler, FrameWorkQueue } from '../../src/graphics/performance/frame-profiler.mjs';
import { createUnifiedP0PerformanceBridge } from '../../src/rendering/p0-unified-performance-bridge.mjs';

function fixture() {
  let clock = 0;
  const now = () => clock;
  const profiler = new FrameProfiler({ now });
  const workQueue = new FrameWorkQueue({ now, budgetMs: 1, maxJobsPerFrame: 1 });
  const renderer = {
    info: { render: { calls: 0, triangles: 240 }, memory: { textures: 2, geometries: 3 }, programs: [] },
    render() { this.info.render.calls += 1; }
  };
  const bridge = createUnifiedP0PerformanceBridge({
    renderer, profiler, workQueue, gl: null, now, targetFrameMs: 33.333,
    reportIntervalMs: 100
  });
  return { bridge, profiler, workQueue, renderer, advance(ms) { clock += ms; } };
}

test('composes both existing probes around exactly one render and one work queue', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; f.advance(0.25); }, 'deferred-upload');
  f.bridge.renderFrame({}, {}, {
    timestamp: 0,
    frameElapsedMs: 20,
    draw({ renderer }) { renderer.info.render.calls += 1; f.advance(5); }
  });
  assert.equal(f.renderer.info.render.calls, 1);
  assert.equal(jobs, 1);
  const report = f.bridge.report();
  assert.equal(report.frameProfiler.sampleCount, 1);
  assert.equal(report.renderLoop.render.calls, 1);
  assert.equal(report.lastFrame.phases.render, 5);
  assert.equal(report.lastFrame.phases.background, 0.25);
});

test('morph transient is visible in both diagnostics and pauses deferred work', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; }, 'texture-upload');
  const token = f.bridge.beginTransient('dragon-morph');
  f.bridge.renderFrame({}, {}, { timestamp: 0, morphActive: true, frameElapsedMs: 18 });
  f.advance(42);
  const duration = f.bridge.endTransient(token);
  const report = f.bridge.report();
  assert.equal(jobs, 0);
  assert.equal(duration.name, 'dragon-morph');
  assert.equal(duration.durationMs, 42);
  assert.equal(report.frameProfiler.activeTransients.length, 0);
  assert.equal(report.renderLoop.events.durations['dragon-morph'].worstMs, 42);
  assert.equal(report.renderLoop.frameTimes.morph.samples, 1);
});

test('post-render elapsed measurement prevents stale-headroom work', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; }, 'decode');
  f.bridge.renderFrame({}, {}, {
    timestamp: 0,
    frameElapsedMs: 10,
    readFrameElapsedMs: () => 35,
    draw() { f.advance(8); }
  });
  assert.equal(jobs, 0);
  assert.equal(f.profiler.active.size, 0);
});

test('post-render elapsed reader is sampled exactly once by the composed bridge', () => {
  const f = fixture();
  let reads = 0;
  f.bridge.renderFrame({}, {}, {
    timestamp: 0,
    readFrameElapsedMs() { reads += 1; return 35; },
    draw() { f.advance(8); }
  });
  assert.equal(reads, 1);
  assert.equal(f.bridge.report().renderLoop.frameTimes.normal.worstMs, 35);
  assert.equal(f.profiler.active.size, 0);
});

test('dispose is idempotent and closes both layers', () => {
  const f = fixture();
  f.bridge.dispose();
  f.bridge.dispose();
  assert.equal(f.workQueue.paused, true);
  assert.throws(() => f.bridge.renderFrame({}, {}), /disposed/);
});
