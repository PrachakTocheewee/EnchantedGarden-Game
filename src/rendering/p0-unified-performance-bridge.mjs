import { createRenderLoopBridge } from './p0-render-loop-bridge.mjs';
import { createExistingProfilerAdapter } from './p0-existing-profiler-adapter.mjs';

/**
 * Composes the existing P0 GPU/event/render probe with the existing
 * FrameProfiler + FrameWorkQueue adapter around one host-owned render call.
 * The inner bridge owns render/GPU/event diagnostics; the outer adapter owns
 * frame phases and the only background-work queue. No RAF or second draw is
 * created. Call from the application's existing RAF callback.
 */
export function createUnifiedP0PerformanceBridge({
  renderer,
  profiler,
  workQueue,
  gl = renderer?.getContext?.(),
  now = () => globalThis.performance?.now?.() ?? Date.now(),
  targetFrameMs = 1000 / 30,
  reportIntervalMs = 1000,
  onReport = null,
  readSystemMetrics = null
} = {}) {
  const renderLoop = createRenderLoopBridge({
    renderer, gl, now, reportIntervalMs, onReport, readSystemMetrics,
    // Use only the existing FrameWorkQueue below; two queues would
    // double-schedule uploads/decodes and obscure performance attribution.
    prewarmQueue: null
  });
  let frameAdapter;
  try {
    frameAdapter = createExistingProfilerAdapter({
      profiler, workQueue, renderer, targetFrameMs
    });
  } catch (error) {
    renderLoop.dispose();
    throw error;
  }

  let disposed = false;
  return {
    renderFrame(scene, camera, {
      timestamp = now(),
      morphActive = false,
      frameElapsedMs = null,
      readFrameElapsedMs = null,
      draw = null,
      meta = {},
      hostMetrics = {},
      targetMs = targetFrameMs
    } = {}) {
      if (disposed) throw new Error('unified P0 bridge disposed');
      return frameAdapter.renderFrame({
        morphActive, frameElapsedMs, readFrameElapsedMs, meta, hostMetrics,
        render: () => renderLoop.renderFrame(scene, camera, {
          timestamp, morphActive, frameElapsedMs, readFrameElapsedMs, targetFrameMs: targetMs, draw
        })
      });
    },
    beginTransient(name) {
      if (disposed) throw new Error('unified P0 bridge disposed');
      const profilerToken = frameAdapter.beginTransient(name);
      try {
        const eventToken = renderLoop.beginEvent(name, { source: 'host-transient' });
        return { profilerToken, eventToken };
      } catch (error) {
        frameAdapter.endTransient(profilerToken);
        throw error;
      }
    },
    endTransient(token) {
      if (disposed) throw new Error('unified P0 bridge disposed');
      if (!token || !Number.isInteger(token.profilerToken) || !Number.isInteger(token.eventToken)) {
        throw new TypeError('invalid transient token');
      }
      const eventEnded = renderLoop.endEvent(token.eventToken);
      const duration = frameAdapter.endTransient(token.profilerToken);
      return { ...duration, eventEnded };
    },
    report() {
      return {
        frameProfiler: frameAdapter.snapshot(),
        renderLoop: renderLoop.report(),
        lastFrame: frameAdapter.lastSample
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      frameAdapter.dispose();
      renderLoop.dispose();
    }
  };
}
