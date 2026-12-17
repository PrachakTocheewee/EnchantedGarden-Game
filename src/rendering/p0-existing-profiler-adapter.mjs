/**
 * Adapter that connects the existing FrameProfiler / FrameWorkQueue to an
 * application's already-owned RAF loop. It does not create a second sampler,
 * RAF, renderer, or alter scene/dragon choreography.
 *
 * Pass the elapsed RAF frame time measured by the host. Background work only
 * runs when the remaining budget can accommodate the queue's configured slice.
 */
export function createExistingProfilerAdapter({
  profiler,
  workQueue,
  renderer,
  targetFrameMs = 1000 / 30
} = {}) {
  if (!profiler || typeof profiler.beginFrame !== 'function' ||
      typeof profiler.measure !== 'function' || typeof profiler.endFrame !== 'function') {
    throw new TypeError('existing FrameProfiler is required');
  }
  if (!workQueue || typeof workQueue.setPaused !== 'function' ||
      typeof workQueue.flushFrame !== 'function' || !Number.isFinite(workQueue.budgetMs)) {
    throw new TypeError('existing FrameWorkQueue is required');
  }
  if (!renderer?.info) throw new TypeError('renderer.info is required');
  if (!Number.isFinite(targetFrameMs) || targetFrameMs <= 0) {
    throw new RangeError('targetFrameMs must be positive');
  }

  let disposed = false;
  let lastSample = null;

  function renderFrame({
    render,
    morphActive = false,
    frameElapsedMs = null,
    readFrameElapsedMs = null,
    meta = {},
    hostMetrics = {}
  } = {}) {
    if (disposed) throw new Error('adapter disposed');
    if (typeof render !== 'function') throw new TypeError('render callback is required');
    if (typeof morphActive !== 'boolean') throw new TypeError('morphActive must be boolean');
    if (frameElapsedMs !== null &&
        (!Number.isFinite(frameElapsedMs) || frameElapsedMs < 0)) {
      throw new RangeError('frameElapsedMs must be non-negative');
    }
    if (readFrameElapsedMs !== null && typeof readFrameElapsedMs !== 'function') {
      throw new TypeError('readFrameElapsedMs must be a function');
    }

    const frame = profiler.beginFrame({ ...meta, morphActive });
    workQueue.setPaused(morphActive);
    let result;
    let succeeded = false;
    try {
      result = profiler.measure(frame, 'render', render);
      succeeded = true;
      return result;
    } finally {
      // Do not inject background work during morph, after a failed draw, or
      // when the measured frame has insufficient headroom for one queue slice.
      // Prefer a fresh post-draw RAF elapsed reading. A value captured before
      // render is stale and can overestimate headroom by the entire draw cost.
      let elapsedForBudget = frameElapsedMs;
      if (succeeded && readFrameElapsedMs) {
        try {
          const measured = readFrameElapsedMs();
          elapsedForBudget = Number.isFinite(measured) && measured >= 0 ? measured : null;
        } catch { elapsedForBudget = null; }
      }
      if (succeeded && !morphActive && elapsedForBudget !== null) {
        const headroom = targetFrameMs - elapsedForBudget;
        workQueue.setPaused(headroom < workQueue.budgetMs);
        if (!workQueue.paused) profiler.measure(frame, 'background', () => workQueue.flushFrame());
      }
      lastSample = profiler.endFrame(frame, renderer.info, hostMetrics);
    }
  }

  return {
    renderFrame,
    beginTransient(name) {
      if (disposed) throw new Error('adapter disposed');
      return profiler.beginTransient(name);
    },
    endTransient(token) {
      if (disposed) throw new Error('adapter disposed');
      return profiler.endTransient(token);
    },
    snapshot() {
      return profiler.snapshot();
    },
    get lastSample() {
      return lastSample && { ...lastSample, phases: { ...lastSample.phases } };
    },
    dispose() {
      disposed = true;
      workQueue.setPaused(true);
    }
  };
}
