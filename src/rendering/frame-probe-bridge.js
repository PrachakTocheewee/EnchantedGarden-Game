/**
 * Adapter for the renderer's existing createFrameProbe + createPerformanceReview.
 * It deliberately does not create a second RAF loop or duplicate FPS sampler.
 * Call measure() around the same render callback already used by the live loop.
 */
export function createFrameProbeBridge({ frameProbe, performanceReview, capacity = 240 } = {}) {
  if (!frameProbe || typeof frameProbe.measure !== 'function') {
    throw new TypeError('frameProbe.measure(render) is required');
  }
  if (!performanceReview || typeof performanceReview.record !== 'function') {
    throw new TypeError('performanceReview.record(now) is required');
  }
  if (!Number.isInteger(capacity) || capacity < 8) {
    throw new RangeError('capacity must be an integer >= 8');
  }

  const morphFrames = [];
  const morphGpuFrames = [];
  let frames = 0;
  let morphFrameCount = 0;
  let worstMorphMs = 0;
  let lastSample = null;

  function measure({ now, morphActive = false, render } = {}) {
    if (!Number.isFinite(now)) throw new TypeError('now must be a finite timestamp');
    if (typeof render !== 'function') throw new TypeError('render callback is required');

    // Existing probe remains the source of CPU/GPU timings and renderer counters.
    const sample = frameProbe.measure(render);
    performanceReview.record(now);
    const cpuMs = Number.isFinite(sample?.cpuMs) ? sample.cpuMs : null;
    const gpuMs = Number.isFinite(sample?.gpuMs) ? sample.gpuMs : null;
    const entry = { now, cpuMs, gpuMs, morphActive: !!morphActive };
    frames += 1;

    if (morphActive) {
      morphFrameCount += 1;
      if (gpuMs !== null) {
        morphGpuFrames.push(gpuMs);
        if (morphGpuFrames.length > capacity) morphGpuFrames.shift();
      }
      if (cpuMs !== null) {
        morphFrames.push(cpuMs);
        if (morphFrames.length > capacity) morphFrames.shift();
        worstMorphMs = Math.max(worstMorphMs, cpuMs);
      }
    }
    lastSample = entry;
    return sample;
  }

  function snapshot() {
    const sorted = morphFrames.slice().sort((a, b) => a - b);
    const sortedGpu = morphGpuFrames.slice().sort((a, b) => a - b);
    const percentile = p => sorted.length
      ? sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)]
      : null;
    const gpuPercentile = p => sortedGpu.length
      ? sortedGpu[Math.min(sortedGpu.length - 1, Math.ceil(p * sortedGpu.length) - 1)]
      : null;
    return {
      frames,
      morphFrameCount,
      morphSamples: sorted.length,
      morphMedianMs: percentile(0.5),
      morphP95Ms: percentile(0.95),
      morphP99Ms: percentile(0.99),
      morphGpuMedianMs: gpuPercentile(0.5),
      morphGpuP95Ms: gpuPercentile(0.95),
      morphGpuP99Ms: gpuPercentile(0.99),
      worstMorphMs: morphFrameCount ? worstMorphMs : null,
      lastSample: lastSample && { ...lastSample }
    };
  }

  function reset() {
    morphFrames.length = 0;
    morphGpuFrames.length = 0;
    frames = 0;
    morphFrameCount = 0;
    worstMorphMs = 0;
    lastSample = null;
  }

  return { measure, snapshot, reset };
}
