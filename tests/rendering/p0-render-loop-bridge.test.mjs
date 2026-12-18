import test from 'node:test';
import assert from 'node:assert/strict';
import { createRenderLoopBridge } from '../../src/rendering/p0-render-loop-bridge.mjs';

function makeRenderer() {
  return {
    info: { render: { calls: 8, triangles: 1200, points: 4, lines: 0 }, memory: { textures: 3, geometries: 5 }, programs: [{}] },
    render() { this.info.render.calls += 1; }
  };
}

test('bridge wraps existing render without owning the RAF loop', () => {
  const renderer = makeRenderer();
  let t = 0;
  const reports = [];
  const bridge = createRenderLoopBridge({ renderer, gl: null, now: () => ++t, reportIntervalMs: 100, onReport: r => reports.push(r) });
  bridge.renderFrame({}, {}, { timestamp: 0 });
  bridge.renderFrame({}, {}, { timestamp: 16 });
  assert.equal(renderer.info.render.calls, 10);
  assert.equal(bridge.report().render.triangles, 1200);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].gpuTimerSupported, false);
  bridge.dispose();
});

test('morph frames are tagged, timed, and prewarm is deferred during morph', () => {
  const renderer = makeRenderer();
  let t = 0;
  let steps = 0;
  const queue = { pending: 1, tick({ morph }) { if (!morph) steps++; } };
  const bridge = createRenderLoopBridge({ renderer, gl: null, prewarmQueue: queue, now: () => ++t });
  bridge.renderFrame({}, {}, { timestamp: 0, morphActive: true });
  assert.equal(steps, 0);
  bridge.renderFrame({}, {}, { timestamp: 20, morphActive: true });
  bridge.renderFrame({}, {}, { timestamp: 80, morphActive: false });
  assert.equal(steps, 1);
  const report = bridge.report();
  assert.equal(report.frameTimes.morph.samples, 1);
  assert.equal(report.frameTimes.normal.samples, 1);
  assert.equal(report.frameTimes.normal.worstMs, 60);
  assert.equal(report.events.recent.filter(event => event.name === 'morph:start').length, 1);
  assert.equal(report.events.recent.find(event => event.name === 'morph:end').detail.durationMs, 80);
  assert.equal(report.events.durations.morph.worstMs, 80);
  bridge.dispose();
});

test('owner event hooks record shader and texture lifecycle durations', () => {
  const bridge = createRenderLoopBridge({ renderer: makeRenderer(), gl: null, now: () => 0 });
  const token = bridge.beginEvent('shaderCompile', { program: 'dragon-morph' }, 10);
  bridge.endEvent(token, 18);
  bridge.markEvent('textureUpload', { texture: 'dragon-normal' }, 20);
  const report = bridge.report().events;
  assert.equal(report.durations.shaderCompile.worstMs, 8);
  assert.equal(report.recent.at(-1).name, 'textureUpload');
  bridge.dispose();
});

test('complete postprocess draw callback records host frame time and avoids a second render', () => {
  const renderer = makeRenderer();
  let t = 0;
  let composerCalls = 0;
  let queuedFrameMs = null;
  const queue = { pending: 1, tick(options) { queuedFrameMs = options.frameMs; } };
  const bridge = createRenderLoopBridge({ renderer, gl: null, prewarmQueue: queue, now: () => ++t });
  const result = bridge.renderFrame({}, {}, {
    timestamp: 0,
    frameElapsedMs: 19,
    draw({ renderer: target }) { composerCalls++; target.info.render.calls += 3; return 'composer-result'; }
  });
  assert.equal(result, 'composer-result');
  assert.equal(composerCalls, 1);
  assert.equal(renderer.info.render.calls, 11);
  assert.equal(queuedFrameMs, 19);
  assert.equal(bridge.report().frameTimes.normal.worstMs, 19);
  bridge.dispose();
});

test('prewarm is skipped after a failed render', () => {
  const renderer = makeRenderer();
  renderer.render = () => { throw new Error('render failed'); };
  let ticks = 0;
  const bridge = createRenderLoopBridge({
    renderer, gl: null, prewarmQueue: { pending: 1, tick() { ticks++; } }, now: () => 10
  });
  assert.throws(() => bridge.renderFrame({}, {}, { timestamp: 0 }), /render failed/);
  assert.equal(ticks, 0);
  bridge.dispose();
});

test('render exceptions propagate and bridge can still be disposed', () => {
  const renderer = makeRenderer();
  renderer.render = () => { throw new Error('render failed'); };
  const bridge = createRenderLoopBridge({ renderer, gl: null, now: () => 10 });
  assert.throws(() => bridge.renderFrame({}, {}, { timestamp: 0 }), /render failed/);
  bridge.dispose();
  assert.throws(() => bridge.renderFrame({}, {}, { timestamp: 1 }), /disposed/);
});

test('invalid integration inputs fail early', () => {
  assert.throws(() => createRenderLoopBridge({ renderer: {} }), /renderer/);
  assert.throws(() => createRenderLoopBridge({ renderer: makeRenderer(), reportIntervalMs: 10 }), /reportIntervalMs/);
  const bridge = createRenderLoopBridge({ renderer: makeRenderer(), gl: null });
  assert.throws(() => bridge.renderFrame({}, {}, { draw: true }), /draw/);
  assert.throws(() => bridge.renderFrame({}, {}, { frameElapsedMs: -1 }), /frameElapsedMs/);
  bridge.dispose();
});


test('owner system metrics are snapshotted into live reports without mutating renderer state', () => {
  const renderer = makeRenderer();
  const samples = { shadowUpdates: 2, reflectionUpdates: 1, particleCount: 48, morphTransientBytes: 1024 };
  let latest;
  const bridge = createRenderLoopBridge({
    renderer, gl: null, now: () => 1,
    readSystemMetrics: () => samples,
    onReport: report => { latest = report; }
  });
  bridge.renderFrame({}, {}, { timestamp: 0 });
  assert.deepEqual(latest.systemMetrics, samples);
  assert.notEqual(latest.systemMetrics, samples);
  samples.shadowUpdates = 9;
  assert.equal(latest.systemMetrics.shadowUpdates, 2);
  assert.equal(bridge.report().systemMetrics.shadowUpdates, 9);
  bridge.dispose();
});

test('system metrics callback failures are reported and do not break rendering', () => {
  const renderer = makeRenderer();
  const bridge = createRenderLoopBridge({
    renderer, gl: null, readSystemMetrics() { throw new Error('metrics unavailable'); }
  });
  bridge.renderFrame({}, {}, { timestamp: 0 });
  assert.deepEqual(bridge.report().systemMetrics, { error: 'metrics unavailable' });
  bridge.dispose();
});

test('system metrics callback must be callable when supplied', () => {
  assert.throws(() => createRenderLoopBridge({ renderer: makeRenderer(), readSystemMetrics: true }), /readSystemMetrics/);
});

test('prewarm budget uses the full RAF interval when host omits elapsed time', () => {
  const renderer = makeRenderer();
  let t = 0;
  const observed = [];
  const bridge = createRenderLoopBridge({
    renderer,
    gl: null,
    now: () => ++t,
    prewarmQueue: { pending: 1, tick(options) { observed.push(options.frameMs); } }
  });
  bridge.renderFrame({}, {}, { timestamp: 100 });
  bridge.renderFrame({}, {}, { timestamp: 118 });
  assert.deepEqual(observed, [1, 18]);
  assert.equal(bridge.report().frameIntervalMs, 18);
  bridge.dispose();
});


test('samples full frame elapsed after the draw callback completes', () => {
  const renderer = makeRenderer();
  let elapsed = 7;
  let drawFinished = false;
  const bridge = createRenderLoopBridge({ renderer, gl: null, now: () => 10 });
  bridge.renderFrame({}, {}, {
    timestamp: 0,
    frameElapsedMs: 3,
    readFrameElapsedMs() {
      assert.equal(drawFinished, true);
      return elapsed;
    },
    draw() {
      drawFinished = true;
      elapsed = 41;
    }
  });
  assert.equal(bridge.report().frameTimes.normal.worstMs, 41);
  bridge.dispose();
});

test('invalid post-draw elapsed reader is rejected before drawing', () => {
  const bridge = createRenderLoopBridge({ renderer: makeRenderer(), gl: null });
  assert.throws(() => bridge.renderFrame({}, {}, { readFrameElapsedMs: true }), /readFrameElapsedMs/);
  bridge.dispose();
});
