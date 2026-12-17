import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameProbeBridge } from '../../src/rendering/frame-probe-bridge.js';

function harness(samples) {
  let index = 0;
  const calls = [];
  return {
    calls,
    frameProbe: {
      measure(render) {
        render();
        return samples[index++];
      }
    },
    performanceReview: {
      record(now) { calls.push(now); }
    }
  };
}

test('bridge delegates timing to existing probe and records morph-only frame samples', () => {
  const h = harness([{ cpuMs: 8, gpuMs: 4 }, { cpuMs: 30, gpuMs: 12 }, { cpuMs: 12, gpuMs: 5 }]);
  const bridge = createFrameProbeBridge({ ...h });
  let rendered = 0;
  bridge.measure({ now: 10, render: () => rendered++ });
  bridge.measure({ now: 20, morphActive: true, render: () => rendered++ });
  bridge.measure({ now: 30, morphActive: true, render: () => rendered++ });

  assert.equal(rendered, 3);
  assert.deepEqual(h.calls, [10, 20, 30]);
  assert.deepEqual(bridge.snapshot(), {
    frames: 3,
    morphFrameCount: 2,
    morphSamples: 2,
    morphMedianMs: 12,
    morphP95Ms: 30,
    morphP99Ms: 30,
    morphGpuMedianMs: 5,
    morphGpuP95Ms: 12,
    morphGpuP99Ms: 12,
    worstMorphMs: 30,
    lastSample: { now: 30, cpuMs: 12, gpuMs: 5, morphActive: true }
  });
});

test('bounded morph history keeps the latest samples and reset clears the window', () => {
  const h = harness(Array.from({ length: 12 }, (_, i) => ({ cpuMs: i + 1, gpuMs: null })));
  const bridge = createFrameProbeBridge({ ...h, capacity: 8 });
  for (let i = 0; i < 12; i++) bridge.measure({ now: i, morphActive: true, render() {} });
  assert.equal(bridge.snapshot().morphSamples, 8);
  assert.equal(bridge.snapshot().morphMedianMs, 8);
  assert.equal(bridge.snapshot().worstMorphMs, 12);
  bridge.reset();
  assert.equal(bridge.snapshot().frames, 0);
  assert.equal(bridge.snapshot().morphP95Ms, null);
  assert.equal(bridge.snapshot().morphGpuP95Ms, null);
});

test('validates dependencies and frame input', () => {
  assert.throws(() => createFrameProbeBridge(), /frameProbe.measure/);
  const h = harness([]);
  const bridge = createFrameProbeBridge(h);
  assert.throws(() => bridge.measure({ now: NaN, render() {} }), /finite timestamp/);
  assert.throws(() => bridge.measure({ now: 1 }), /render callback/);
});
