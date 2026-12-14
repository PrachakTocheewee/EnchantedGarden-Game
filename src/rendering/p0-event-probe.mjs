// Bounded, opt-in event timing for morph, shader and texture lifecycle hooks.
// The caller owns instrumentation points; this module never patches Three.js internals.
export function createEventProbe({ capacity = 256, now = () => globalThis.performance?.now?.() ?? Date.now() } = {}) {
  if (!Number.isInteger(capacity) || capacity < 1) throw new RangeError('capacity');
  if (typeof now !== 'function') throw new TypeError('now');
  const events = new Array(capacity);
  const open = new Map();
  let total = 0;
  let nextId = 1;

  function push(event) {
    events[total % capacity] = event;
    total += 1;
  }

  function timestamp(value) {
    const t = value === undefined ? now() : value;
    if (!Number.isFinite(t)) throw new TypeError('timestamp');
    return t;
  }

  return {
    mark(name, detail = null, at) {
      if (typeof name !== 'string' || !name.trim()) throw new TypeError('event name');
      push({ type: 'mark', name, detail, at: timestamp(at) });
    },
    begin(name, detail = null, at) {
      if (typeof name !== 'string' || !name.trim()) throw new TypeError('event name');
      const token = nextId++;
      open.set(token, { name, detail, at: timestamp(at) });
      return token;
    },
    end(token, at) {
      const start = open.get(token);
      if (!start) return false;
      const endedAt = timestamp(at);
      const durationMs = endedAt - start.at;
      if (durationMs < 0) throw new RangeError('event end precedes start');
      open.delete(token);
      push({ type: 'duration', name: start.name, detail: start.detail, at: endedAt, durationMs });
      return true;
    },
    report() {
      const count = Math.min(total, capacity);
      const recent = [];
      const first = total - count;
      for (let i = first; i < total; i += 1) recent.push(events[i % capacity]);
      const durations = {};
      for (const event of recent) {
        if (event.type !== 'duration') continue;
        (durations[event.name] ??= []).push(event.durationMs);
      }
      const summary = {};
      for (const [name, values] of Object.entries(durations)) {
        values.sort((a, b) => a - b);
        const q = p => values[Math.max(0, Math.ceil(values.length * p) - 1)];
        summary[name] = {
          samples: values.length,
          medianMs: q(0.5),
          p95Ms: q(0.95),
          p99Ms: q(0.99),
          worstMs: q(1)
        };
      }
      return {
        totalEvents: total,
        retainedEvents: count,
        openEvents: open.size,
        durations: summary,
        recent
      };
    },
    clear() {
      events.fill(undefined);
      total = 0;
      open.clear();
    }
  };
}
