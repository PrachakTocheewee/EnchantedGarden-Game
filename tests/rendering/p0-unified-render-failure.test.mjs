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
    info: { render: { calls: 0, triangles: 0 }, memory: { textures: 0, geometries: 0 }, programs: [] },
    render() { this.info.render.calls += 1; }
  };
  const bridge = createUnifiedP0PerformanceBridge({
    renderer, profiler, workQueue, gl: null, now, reportIntervalMs: 100
  });
  return { bridge, profiler, workQueue, renderer, advance(ms) { clock += ms; } };
}

test('render exceptions propagate while profiler state is closed and deferred work stays queued', () => {
  const f = fixture();
  let jobs = 0;
  f.workQueue.enqueue(() => { jobs += 1; }, 'deferred-texture-upload');
  const failure = new Error('composer render failed');

  assert.throws(
    () => f.bridge.renderFrame({}, {}, {
      timestamp: 0,
      morphActive: true,
      draw() {
        f.advance(12);
        throw failure;
      }
    }),
    error => error === failure
  );

  assert.equal(jobs, 0);
  assert.equal(f.profiler.active.size, 0);
  assert.equal(f.workQueue.pending, 1);
  assert.equal(f.workQueue.paused, true);
  assert.equal(f.bridge.report().lastFrame.durationMs, 12);
  f.bridge.dispose();
});

test('a failed deferred job closes its frame and does not poison the next render', () => {
  const f = fixture();
  const failure = new Error('texture upload failed');
  f.workQueue.enqueue(() => { throw failure; }, 'broken-upload');

  assert.throws(
    () => f.bridge.renderFrame({}, {}, {
      timestamp: 0,
      frameElapsedMs: 1,
      draw() { f.advance(2); }
    }),
    error => error === failure
  );
  assert.equal(f.profiler.active.size, 0);
  assert.equal(f.profiler.snapshot().sampleCount, 1);

  f.bridge.renderFrame({}, {}, {
    timestamp: 16,
    frameElapsedMs: 40,
    draw() { f.advance(2); }
  });
  assert.equal(f.profiler.active.size, 0);
  assert.equal(f.profiler.snapshot().sampleCount, 2);
  assert.equal(f.bridge.report().lastFrame.phases.render, 2);
  f.bridge.dispose();
});
