// Standalone P0 frame sampler; no renderer dependency or visual changes.
// Samples every RAF interval, including the frame that crosses a phase boundary.
export function createFrameProbe(capacity = 2048) {
  if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('capacity');
  const buffers = { normal: new Float64Array(capacity), morph: new Float64Array(capacity) };
  const counts = { normal: 0, morph: 0 };
  let previous = null;

  return {
    sample(now, morph = false, elapsedMs = null) {
      if (!Number.isFinite(now)) throw new TypeError('timestamp');
      if (typeof morph !== 'boolean') throw new TypeError('morph');
      if (elapsedMs !== null && (!Number.isFinite(elapsedMs) || elapsedMs < 0)) {
        throw new RangeError('elapsedMs');
      }
      const phase = morph ? 'morph' : 'normal';
      const duration = elapsedMs ?? (previous === null ? null : now - previous);
      if (duration !== null && duration >= 0) {
        const n = counts[phase]++;
        buffers[phase][n % capacity] = duration;
      }
      previous = now;
      return duration;
    },
    resetClock() { previous = null; },
    report() {
      const result = {};
      for (const key of Object.keys(buffers)) {
        const n = Math.min(counts[key], capacity);
        const a = Array.from(buffers[key].subarray(0, n)).sort((x, y) => x - y);
        const q = p => n ? a[Math.max(0, Math.ceil(n * p) - 1)] : null;
        result[key] = {
          samples: n,
          totalSamples: counts[key],
          medianMs: q(0.5),
          p95Ms: q(0.95),
          p99Ms: q(0.99),
          worstMs: q(1)
        };
      }
      return result;
    }
  };
}
