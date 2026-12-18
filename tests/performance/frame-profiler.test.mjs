import test from "node:test";
import assert from "node:assert/strict";
import { createFrameProfiler, createRenderMaintenance } from "../../src/performance/frame-profiler.mjs";

test("records bounded frame samples and percentile summaries", () => {
  let t = 0;
  const profiler = createFrameProfiler({ capacity: 3, now: () => t });
  for (const frameMs of [10, 20, 30, 40]) {
    t += frameMs;
    profiler.record({ timestamp: t, cpuFrameMs: frameMs });
  }
  const report = profiler.snapshot();
  assert.equal(report.count, 3);
  assert.equal(report.frameMs.median, 30);
  assert.equal(report.frameMs.p95, 40);
  assert.equal(report.frameMs.worst, 40);
});

test("captures renderer counters and morph-only frame timings", () => {
  let t = 100;
  const profiler = createFrameProfiler({ now: () => t });
  profiler.beginMorph();
  profiler.record({ timestamp: t, cpuFrameMs: 18, morph: true, renderer: { info: { render: { calls: 17, triangles: 9000 }, memory: { geometries: 4, textures: 8 } } } });
  t += 115;
  profiler.record({ timestamp: t, cpuFrameMs: 115, morph: true });
  const morph = profiler.snapshot().morphFrameMs;
  assert.equal(morph.count, 2);
  assert.equal(morph.worst, 115);
  assert.equal(profiler.snapshot().latest.drawCalls, null);
  assert.deepEqual(profiler.endMorph(), { durationMs: 115, frames: 2 });
});

test("instrumentation counters are explicit and reject unknown names", () => {
  const profiler = createFrameProfiler();
  profiler.mark("shaderCompiles", 2);
  profiler.mark("textureUploads");
  assert.equal(profiler.snapshot().counters.shaderCompiles, 2);
  assert.equal(profiler.snapshot().counters.textureUploads, 1);
  assert.throws(() => profiler.mark("mystery"), /unknown counter/);
});

test("maintenance jobs are cadence limited and independently removable", () => {
  let t = 0;
  let shadows = 0;
  let reflections = 0;
  const maintenance = createRenderMaintenance({ now: () => t });
  maintenance.register("shadow", 100, () => shadows++);
  maintenance.register("reflection", 250, () => reflections++);
  assert.deepEqual(maintenance.tick(), ["shadow", "reflection"]);
  t = 120;
  assert.deepEqual(maintenance.tick(), ["shadow"]);
  t = 260;
  assert.deepEqual(maintenance.tick(), ["shadow", "reflection"]);
  assert.equal(maintenance.remove("shadow"), true);
  t = 400;
  assert.deepEqual(maintenance.tick(), []);
  assert.equal(shadows, 3);
  assert.equal(reflections, 2);
});
