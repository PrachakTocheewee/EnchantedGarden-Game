/**
 * Lightweight, opt-in WebGL render diagnostics.
 *
 * Attach to the existing animation loop; this module never creates a renderer,
 * schedules frames, changes scene quality, or alters character choreography.
 * All timings use the caller's monotonic clock (normally performance.now()).
 */
const percentile = (sorted, p) => {
  if (!sorted.length) return null;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1));
  return sorted[index];
};

export function createFrameProfiler({ capacity = 600, now = () => globalThis.performance?.now?.() ?? Date.now(), onSample } = {}) {
  if (!Number.isInteger(capacity) || capacity < 2) throw new RangeError("capacity must be an integer >= 2");
  const samples = [];
  let previous = null;
  let morphStartedAt = null;
  let morphFrames = 0;
  const counters = { shaderCompiles: 0, textureUploads: 0, gcEvents: 0, allocations: 0 };

  function mark(name, amount = 1) {
    if (!(name in counters)) throw new RangeError(`unknown counter: ${name}`);
    counters[name] += Math.max(0, Number(amount) || 0);
  }

  function beginMorph() {
    if (morphStartedAt === null) morphStartedAt = now();
    morphFrames = 0;
  }

  function endMorph() {
    if (morphStartedAt === null) return null;
    const durationMs = Math.max(0, now() - morphStartedAt);
    const result = { durationMs, frames: morphFrames };
    morphStartedAt = null;
    morphFrames = 0;
    return result;
  }

  function record({ timestamp = now(), cpuFrameMs, gpuFrameMs = null, renderer, morph = false, phases = {} } = {}) {
    const deltaMs = previous === null ? null : Math.max(0, timestamp - previous);
    previous = timestamp;
    if (morph && morphStartedAt !== null) morphFrames++;
    const info = renderer?.info;
    const memory = info?.memory ?? {};
    const render = info?.render ?? {};
    const sample = {
      timestamp,
      frameMs: Number.isFinite(cpuFrameMs) ? cpuFrameMs : deltaMs,
      gpuFrameMs: Number.isFinite(gpuFrameMs) ? gpuFrameMs : null,
      phases: { ...phases },
      drawCalls: Number.isFinite(render.calls) ? render.calls : null,
      triangles: Number.isFinite(render.triangles) ? render.triangles : null,
      geometries: Number.isFinite(memory.geometries) ? memory.geometries : null,
      textures: Number.isFinite(memory.textures) ? memory.textures : null,
      morph: Boolean(morph),
      counters: { ...counters }
    };
    samples.push(sample);
    if (samples.length > capacity) samples.shift();
    onSample?.(sample);
    return sample;
  }

  function snapshot() {
    const frames = samples.map(s => s.frameMs).filter(Number.isFinite).sort((a,b)=>a-b);
    const morphFramesList = samples.filter(s => s.morph).map(s=>s.frameMs).filter(Number.isFinite).sort((a,b)=>a-b);
    const avg = frames.length ? frames.reduce((a,b)=>a+b,0)/frames.length : null;
    return {
      count: samples.length,
      frameMs: { median: percentile(frames,.5), p95: percentile(frames,.95), p99: percentile(frames,.99), worst: frames.at(-1) ?? null, mean: avg },
      morphFrameMs: { count: morphFramesList.length, median: percentile(morphFramesList,.5), p95: percentile(morphFramesList,.95), p99: percentile(morphFramesList,.99), worst: morphFramesList.at(-1) ?? null },
      counters: { ...counters },
      latest: samples.at(-1) ?? null
    };
  }

  return { record, mark, beginMorph, endMorph, snapshot, clear() { samples.length=0; previous=null; } };
}

/**
 * Run optional expensive maintenance only when its cadence expires. The caller
 * supplies tasks (e.g. shadow/reflection refresh) and invokes tick per frame.
 */
export function createRenderMaintenance({ now = () => globalThis.performance?.now?.() ?? Date.now() } = {}) {
  const jobs = new Map();
  return {
    register(name, intervalMs, run) {
      if (!name || !(intervalMs >= 0) || typeof run !== "function") throw new TypeError("invalid maintenance job");
      jobs.set(name, { intervalMs, run, last: -Infinity });
    },
    tick() {
      const time = now();
      const ran = [];
      for (const [name, job] of jobs) {
        if (time - job.last >= job.intervalMs) {
          job.last = time;
          job.run(time);
          ran.push(name);
        }
      }
      return ran;
    },
    remove(name) { return jobs.delete(name); }
  };
}
