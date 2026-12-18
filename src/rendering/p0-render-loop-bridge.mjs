import { createFrameProbe } from './p0-frame-probe.mjs';
import { createGpuProbe, readRenderCounters } from './p0-gpu-probe.mjs';
import { createEventProbe } from './p0-event-probe.mjs';

// Opt-in bridge for an existing RAF loop. The host remains responsible for RAF,
// scene updates and choosing the exact render pipeline.
export function createRenderLoopBridge({
  renderer,
  gl = renderer?.getContext?.(),
  prewarmQueue = null,
  now = () => globalThis.performance?.now?.() ?? Date.now(),
  reportIntervalMs = 1000,
  onReport = null,
  readSystemMetrics = null,
  maxGpuQueries = 6,
  eventCapacity = 256
} = {}) {
  if (!renderer?.render || !renderer?.info) throw new TypeError('renderer with render() and info is required');
  if (!Number.isFinite(reportIntervalMs) || reportIntervalMs < 100) throw new RangeError('reportIntervalMs');
  if (onReport !== null && typeof onReport !== 'function') throw new TypeError('onReport');
  if (readSystemMetrics !== null && typeof readSystemMetrics !== 'function') throw new TypeError('readSystemMetrics');
  const frames = createFrameProbe();
  const events = createEventProbe({ capacity: eventCapacity, now });
  const gpu = gl ? createGpuProbe(gl, maxGpuQueries) : null;
  let lastReportAt = -Infinity;
  let previousTextures = null;
  let lastCpuMs = 0;
  let lastFrameIntervalMs = null;
  let morphStartedAt = null;
  let morphEventToken = null;
  let disposed = false;
  const latestGpu = { normal: null, morph: null };

  function readMetrics() {
    if (!readSystemMetrics) return null;
    try {
      const metrics = readSystemMetrics();
      // Snapshot only: do not retain mutable scene-owned objects in reports.
      if (metrics === null || metrics === undefined) return null;
      if (typeof metrics !== 'object' || Array.isArray(metrics)) throw new TypeError('system metrics must be an object');
      return { ...metrics };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }

  function renderFrame(scene, camera, {
    timestamp = now(),
    morphActive = false,
    targetFrameMs = 1000 / 45,
    frameElapsedMs = null,
    readFrameElapsedMs = null,
    draw = null
  } = {}) {
    if (disposed) throw new Error('render loop bridge disposed');
    if (!Number.isFinite(timestamp)) throw new TypeError('timestamp');
    if (typeof morphActive !== 'boolean') throw new TypeError('morphActive');
    if (frameElapsedMs !== null && (!Number.isFinite(frameElapsedMs) || frameElapsedMs < 0)) {
      throw new RangeError('frameElapsedMs');
    }
    if (draw !== null && typeof draw !== 'function') throw new TypeError('draw');
    if (readFrameElapsedMs !== null && typeof readFrameElapsedMs !== 'function') throw new TypeError('readFrameElapsedMs');
    if (morphActive && morphStartedAt === null) {
      morphStartedAt = timestamp;
      morphEventToken = events.begin('morph', null, timestamp);
      events.mark('morph:start', null, timestamp);
    } else if (!morphActive && morphStartedAt !== null) {
      events.end(morphEventToken, timestamp);
      events.mark('morph:end', { durationMs: Math.max(0, timestamp - morphStartedAt) }, timestamp);
      morphStartedAt = null;
      morphEventToken = null;
    }
    if (gpu) gpu.begin(morphActive ? 'morph' : 'normal');
    const cpuStart = now();
    let succeeded = false;
    try {
      const result = draw ? draw({ renderer, scene, camera }) : renderer.render(scene, camera);
      succeeded = true;
      return result;
    } finally {
      lastCpuMs = Math.max(0, now() - cpuStart);
      let measuredFrameMs = frameElapsedMs;
      if (readFrameElapsedMs) {
        try {
          const measured = readFrameElapsedMs();
          measuredFrameMs = Number.isFinite(measured) && measured >= 0 ? measured : null;
        } catch {
          measuredFrameMs = null;
        }
      }
      // Sample after the draw so a host-supplied elapsed measurement includes
      // this frame's render submission, not just work completed before drawing.
      lastFrameIntervalMs = frames.sample(timestamp, morphActive, measuredFrameMs);
      if (gpu) {
        gpu.end();
        gpu.poll((phase, gpuMs) => { latestGpu[phase] = gpuMs; });
      }
      if (succeeded && prewarmQueue) {
        prewarmQueue.tick({
          morph: morphActive,
          // Prefer the full RAF interval; CPU render time alone underestimates
          // update, animation, physics and scheduling work before this draw.
          frameMs: frameElapsedMs ?? lastFrameIntervalMs ?? lastCpuMs,
          targetMs: targetFrameMs
        });
      }
      if (timestamp - lastReportAt >= reportIntervalMs) {
        lastReportAt = timestamp;
        const counters = readRenderCounters(renderer);
        const textures = counters.textures;
        const report = {
          timestamp,
          phase: morphActive ? 'morph' : 'normal',
          cpuRenderMs: lastCpuMs,
          frameIntervalMs: lastFrameIntervalMs,
          frameTimes: frames.report(),
          render: counters,
          textureCountDelta: previousTextures === null ? 0 : textures - previousTextures,
          shaderPrograms: Array.isArray(renderer.info.programs) ? renderer.info.programs.length : null,
          gpuMs: { normal: latestGpu.normal, morph: latestGpu.morph },
          gpuTimerSupported: gpu?.supported ?? false,
          prewarmPending: prewarmQueue?.pending ?? 0,
          jsHeapBytes: globalThis.performance?.memory?.usedJSHeapSize ?? null,
          systemMetrics: readMetrics(),
          events: events.report()
        };
        previousTextures = textures;
        if (onReport) onReport(report);
      }
    }
  }

  return {
    renderFrame,
    markEvent: (name, detail = null, at) => events.mark(name, detail, at),
    beginEvent: (name, detail = null, at) => events.begin(name, detail, at),
    endEvent: (token, at) => events.end(token, at),
    report() {
      return {
        frameTimes: frames.report(),
        cpuRenderMs: lastCpuMs,
        frameIntervalMs: lastFrameIntervalMs,
        render: readRenderCounters(renderer),
        gpuMs: { normal: latestGpu.normal, morph: latestGpu.morph },
        gpuTimerSupported: gpu?.supported ?? false,
        prewarmPending: prewarmQueue?.pending ?? 0,
        systemMetrics: readMetrics(),
        events: events.report()
      };
    },
    resetClock() { frames.resetClock(); },
    dispose() { if (!disposed) { disposed = true; gpu?.dispose(); events.clear(); } }
  };
}
