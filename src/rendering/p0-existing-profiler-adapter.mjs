/**
 * Adapter that connects the existing FrameProfiler / FrameWorkQueue to an
 * application's already-owned RAF loop. It does not create a second sampler,
 * RAF, renderer, or alter scene/dragon choreography.
 *
 * Pass the elapsed RAF frame time measured by the host. Background work only
 * runs when the remaining budget can accommodate the queue's configured slice.
 */
const percentile = (values, p) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
};

export function createExistingProfilerAdapter({
  profiler,
  workQueue,
  renderer,
  targetFrameMs = 1000 / 30,
  morphWindowSize = profiler?.windowSize ?? 240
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
  if (!Number.isInteger(morphWindowSize) || morphWindowSize < 8) {
    throw new RangeError('morphWindowSize must be an integer >= 8');
  }

  let disposed = false;
  let lastSample = null;
  const morphFrames = [];
  const morphDurations = [];

  function pushBounded(list, value) {
    if (!Number.isFinite(value) || value < 0) return;
    list.push(value);
    if (list.length > morphWindowSize) list.shift();
  }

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
      try {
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
      } finally {
        // A queued decode/upload callback is external work and may throw. Close
        // the profiler frame regardless, otherwise one bad job poisons every
        // subsequent frame with a permanently active sample.
        lastSample = profiler.endFrame(frame, renderer.info, hostMetrics);
        if (morphActive) pushBounded(morphFrames, lastSample.durationMs);
      }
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
      const duration = profiler.endTransient(token);
      if (duration?.name === 'dragon-morph') pushBounded(morphDurations, duration.durationMs);
      return duration;
    },
    snapshot() {
      return {
        ...profiler.snapshot(),
        morphFrameMs: {
          sampleCount: morphFrames.length,
          median: percentile(morphFrames, .5),
          p95: percentile(morphFrames, .95),
          p99: percentile(morphFrames, .99),
          worst: morphFrames.length ? Math.max(...morphFrames) : null
        },
        morphDurationMs: {
          sampleCount: morphDurations.length,
          median: percentile(morphDurations, .5),
          p95: percentile(morphDurations, .95),
          p99: percentile(morphDurations, .99),
          worst: morphDurations.length ? Math.max(...morphDurations) : null
        }
      };
    },
    get lastSample() {
      return lastSample && { ...lastSample, phases: { ...lastSample.phases } };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      workQueue.setPaused(true);
    }
  };
}
