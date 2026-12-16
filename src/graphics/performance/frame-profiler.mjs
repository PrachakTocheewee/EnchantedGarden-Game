/**
 * Lightweight, renderer-agnostic frame profiler and transient-work budget.
 *
 * Integration contract:
 *   const profiler = new FrameProfiler({ now: () => performance.now() });
 *   const frame = profiler.beginFrame();
 *   profiler.measure(frame, 'shadow', () => updateShadows());
 *   render();
 *   profiler.endFrame(frame, renderer.info); // pass Three.js renderer.info if available
 *
 * For dragon morph, call beginTransient('dragon-morph') before the existing
 * choreography and endTransient(token) afterwards. This records impact without
 * changing models, timing, or choreography. It deliberately does not sample
 * hardware FPS or claim GPU timings unless the host supplies them.
 */

const DEFAULT_WINDOW = 240;
const percentile = (sorted, p) => sorted.length
  ? sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)]
  : 0;

export class FrameProfiler {
  constructor({ now = () => globalThis.performance?.now?.() ?? Date.now(), windowSize = DEFAULT_WINDOW } = {}) {
    if (typeof now !== 'function') throw new TypeError('now must be a function');
    if (!Number.isInteger(windowSize) || windowSize < 8) throw new RangeError('windowSize must be >= 8');
    this.now = now;
    this.windowSize = windowSize;
    this.frames = [];
    this.active = new Map();
    this.transients = new Map();
    this.nextId = 1;
  }

  beginFrame(meta = {}) {
    const frame = { id: this.nextId++, start: this.now(), phases: {}, meta };
    this.active.set(frame.id, frame);
    return frame;
  }

  measure(frame, phase, callback) {
    if (!this.active.has(frame?.id)) throw new Error('frame is not active');
    if (typeof callback !== 'function') throw new TypeError('callback must be a function');
    const start = this.now();
    try { return callback(); }
    finally {
      const elapsed = Math.max(0, this.now() - start);
      frame.phases[phase] = (frame.phases[phase] ?? 0) + elapsed;
    }
  }

  endFrame(frame, rendererInfo = null, hostMetrics = {}) {
    if (!this.active.delete(frame?.id)) throw new Error('frame is not active');
    const durationMs = Math.max(0, this.now() - frame.start);
    const info = rendererInfo?.render ?? rendererInfo ?? {};
    const sample = {
      id: frame.id,
      durationMs,
      phases: { ...frame.phases },
      drawCalls: finiteOrNull(info.calls),
      triangles: finiteOrNull(info.triangles),
      geometries: finiteOrNull(info.geometries?.length ?? info.geometries),
      textures: finiteOrNull(info.textures?.length ?? info.textures),
      gpuMs: finiteOrNull(hostMetrics.gpuMs),
      cpuMs: finiteOrNull(hostMetrics.cpuMs),
      transient: [...this.transients.values()].map(x => x.name)
    };
    this.frames.push(sample);
    if (this.frames.length > this.windowSize) this.frames.shift();
    return sample;
  }

  beginTransient(name) {
    const token = this.nextId++;
    this.transients.set(token, { name: String(name), start: this.now() });
    return token;
  }

  endTransient(token) {
    const item = this.transients.get(token);
    if (!item) throw new Error('unknown transient token');
    this.transients.delete(token);
    return { name: item.name, durationMs: Math.max(0, this.now() - item.start) };
  }

  snapshot() {
    const values = this.frames.map(x => x.durationMs).sort((a, b) => a - b);
    const mean = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
    const worst = this.frames.reduce((a, b) => Math.max(a, b.durationMs), 0);
    const totals = {};
    for (const frame of this.frames) {
      for (const [key, value] of Object.entries(frame.phases)) totals[key] = (totals[key] ?? 0) + value;
    }
    return {
      sampleCount: values.length,
      frameMs: { median: percentile(values, .5), p95: percentile(values, .95), p99: percentile(values, .99), worst, mean },
      fpsFromMedian: values.length && percentile(values, .5) > 0 ? 1000 / percentile(values, .5) : null,
      phaseTotalsMs: totals,
      drawCalls: latestMetric(this.frames, 'drawCalls'),
      triangles: latestMetric(this.frames, 'triangles'),
      gpuMs: latestMetric(this.frames, 'gpuMs'),
      cpuMs: latestMetric(this.frames, 'cpuMs'),
      activeTransients: [...this.transients.values()].map(x => x.name)
    };
  }
}

function finiteOrNull(value) { return Number.isFinite(value) ? value : null; }
function latestMetric(frames, key) {
  for (let i = frames.length - 1; i >= 0; i--) if (frames[i][key] !== null) return frames[i][key];
  return null;
}

/**
 * Runs queued non-critical work in bounded slices. Jobs are staggered between
 * frames; no work is injected automatically into morph. Call flushFrame from
 * the host render loop and pause it while a critical transient is active.
 */
export class FrameWorkQueue {
  constructor({ now = () => globalThis.performance?.now?.() ?? Date.now(), budgetMs = 1.5, maxJobsPerFrame = 2 } = {}) {
    if (!Number.isFinite(budgetMs) || budgetMs <= 0) throw new RangeError('budgetMs must be > 0');
    if (!Number.isInteger(maxJobsPerFrame) || maxJobsPerFrame < 1) throw new RangeError('maxJobsPerFrame must be >= 1');
    this.now = now;
    this.budgetMs = budgetMs;
    this.maxJobsPerFrame = maxJobsPerFrame;
    this.jobs = [];
    this.paused = false;
  }
  enqueue(run, label = 'background') {
    if (typeof run !== 'function') throw new TypeError('job must be a function');
    this.jobs.push({ run, label });
  }
  setPaused(paused) { this.paused = Boolean(paused); }
  flushFrame() {
    if (this.paused) return { ran: [], remaining: this.jobs.length, paused: true };
    const start = this.now();
    const ran = [];
    while (this.jobs.length && ran.length < this.maxJobsPerFrame) {
      if (ran.length && this.now() - start >= this.budgetMs) break;
      const job = this.jobs.shift();
      job.run();
      ran.push(job.label);
    }
    return { ran, remaining: this.jobs.length, paused: false };
  }
}
