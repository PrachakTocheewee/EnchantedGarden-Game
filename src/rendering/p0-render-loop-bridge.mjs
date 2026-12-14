import { createFrameProbe } from './p0-frame-probe.mjs';
import { createGpuProbe, readRenderCounters } from './p0-gpu-probe.mjs';

// Opt-in bridge for an existing RAF loop. It does not own the loop or alter scene state.
export function createRenderLoopBridge({
  renderer,
  gl = renderer?.getContext?.(),
  prewarmQueue = null,
  now = () => globalThis.performance?.now?.() ?? Date.now(),
  reportIntervalMs = 1000,
  onReport = null,
  maxGpuQueries = 6
} = {}) {
  if (!renderer?.render || !renderer?.info) throw new TypeError('renderer with render() and info is required');
  if (!Number.isFinite(reportIntervalMs) || reportIntervalMs < 100) throw new RangeError('reportIntervalMs');
  if (onReport !== null && typeof onReport !== 'function') throw new TypeError('onReport');
  const frames = createFrameProbe();
  const gpu = gl ? createGpuProbe(gl, maxGpuQueries) : null;
  let lastReportAt = -Infinity;
  let previousTextures = null;
  let lastCpuMs = 0;
  let disposed = false;

  function renderFrame(scene, camera, { timestamp = now(), morphActive = false, targetFrameMs = 1000 / 45 } = {}) {
    if (disposed) throw new Error('render loop bridge disposed');
    if (!Number.isFinite(timestamp)) throw new TypeError('timestamp');
    frames.sample(timestamp, morphActive);
    if (gpu) gpu.begin(morphActive ? 'morph' : 'normal');
    const cpuStart = now();
    try {
      return renderer.render(scene, camera);
    } finally {
      lastCpuMs = Math.max(0, now() - cpuStart);
      if (gpu) {
        gpu.end();
        gpu.poll((phase, gpuMs) => {
          // GPU results are asynchronous; retain the latest values without blocking the render loop.
          latestGpu[phase] = gpuMs;
        });
      }
      if (prewarmQueue) {
        prewarmQueue.tick({ morph: morphActive, frameMs: lastCpuMs, targetMs: targetFrameMs });
      }
      if (timestamp - lastReportAt >= reportIntervalMs) {
        lastReportAt = timestamp;
        const counters = readRenderCounters(renderer);
        const textures = counters.textures;
        const report = {
          timestamp,
          phase: morphActive ? 'morph' : 'normal',
          cpuRenderMs: lastCpuMs,
          frameTimes: frames.report(),
          render: counters,
          textureCountDelta: previousTextures === null ? 0 : textures - previousTextures,
          shaderPrograms: Array.isArray(renderer.info.programs) ? renderer.info.programs.length : null,
          gpuMs: { normal: latestGpu.normal, morph: latestGpu.morph },
          gpuTimerSupported: gpu?.supported ?? false,
          prewarmPending: prewarmQueue?.pending ?? 0,
          jsHeapBytes: globalThis.performance?.memory?.usedJSHeapSize ?? null
        };
        previousTextures = textures;
        if (onReport) onReport(report);
      }
    }
  }

  const latestGpu = { normal: null, morph: null };
  return {
    renderFrame,
    report() {
      return {
        frameTimes: frames.report(),
        cpuRenderMs: lastCpuMs,
        render: readRenderCounters(renderer),
        gpuMs: { normal: latestGpu.normal, morph: latestGpu.morph },
        gpuTimerSupported: gpu?.supported ?? false,
        prewarmPending: prewarmQueue?.pending ?? 0
      };
    },
    resetClock() { frames.resetClock(); },
    dispose() { if (!disposed) { disposed = true; gpu?.dispose(); } }
  };
}
