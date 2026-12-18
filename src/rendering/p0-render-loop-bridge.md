# P0 render-loop bridge integration

Status: opt-in adapter and Node contract tests exist. This is not proof that the live game loop is wired.

## Minimal direct-render hook

Create the bridge once after WebGLRenderer and the existing prewarm queue are ready. The bridge owns neither RAF nor scene updates:

```js
const diagnostics = createRenderLoopBridge({
  renderer,
  prewarmQueue,
  readSystemMetrics: () => ({
    shadowUpdates: shadowSystem.updateCount,
    reflectionUpdates: waterSystem.reflectionUpdateCount,
    particleCount: particleSystem.activeCount,
    morphTransientBytes: dragonMorphController.transientBytes
  }),
  onReport: report => performanceHud?.update(report)
});
function animate(timestamp) {
  requestAnimationFrame(animate);
  controls.update();
  diagnostics.renderFrame(scene, camera, {
    timestamp,
    morphActive: dragonMorphController.isActive(),
    frameElapsedMs: performance.now() - frameStart
  });
}
```

## Post-processing / full pipeline

Pass a draw callback when the project renders through EffectComposer or another pipeline. This ensures the measured CPU/GPU interval covers the actual draw path and avoids accidentally measuring renderer.render while bypassing postprocessing:

```js
diagnostics.renderFrame(scene, camera, {
  timestamp,
  morphActive,
  frameElapsedMs: performance.now() - frameStart,
  draw: () => composer.render()
});
```

The callback is invoked exactly once. Do not call renderer.render again after it. renderer.info counters remain sourced from the same renderer. frameElapsedMs is optional host-loop elapsed time; when supplied it is used to decide whether prewarm work has headroom. Without it, the bridge conservatively uses synchronous draw CPU duration as the estimate. Prewarm never runs during morph and is skipped after a failed draw.

## Captured evidence and limits

- RAF interval distributions split into normal and morph: median/P95/P99/worst.
- Synchronous CPU duration around the supplied draw callback.
- renderer.info draw calls, triangles, points/lines, texture and geometry counts.
- Program count, texture-count delta, optional nonblocking WebGL2 timer-query timing, optional JS heap and bounded owner event markers.
- GPU timer query is asynchronous and may be unavailable; disjoint samples are discarded. renderer.info.memory counts objects, not VRAM bytes. Program count is not shader compile duration. JS heap is not a GC trace. Texture-count delta is not upload bytes or upload stalls. Particle counts require owner-system markers.

The owner should mark shader compile, texture upload, particle lifecycle, morph and GC events at real owning-system hooks; do not monkey-patch Three.js internals. Compare identical camera path, resolution, quality preset and device. Record hardware/driver and warm-up duration. Do not claim FPS or a morph fix until measured on the user's Ryzen 5 3550H / GTX 1650 4GB / 16GB / 1080p machine.

## Safety

No scene/material/light/shadow/reflection/dragon design changes. No storage, network telemetry or deployment. Keep reports developer-only and bounded.


## Existing profiler / work-queue adapter

If the game already owns `FrameProfiler` and `FrameWorkQueue` from `src/graphics/performance/frame-profiler.mjs`, prefer `createExistingProfilerAdapter` rather than creating another frame sampler:

```js
const p0 = createExistingProfilerAdapter({ profiler, workQueue, renderer, targetFrameMs: 1000 / 30 });
// Inside the existing RAF callback, around the same complete render pipeline:
p0.renderFrame({
  render: () => composer ? composer.render() : renderer.render(scene, camera),
  morphActive: dragonMorphController.isActive(),
  frameElapsedMs: performance.now() - frameStart,
  meta: { scene: 'sanctuary' },
  hostMetrics: { gpuMs: lastAvailableGpuQueryMs }
});
```

This adapter delegates sampling and transient tags to the existing profiler. It pauses queued work during morph and only flushes it after a successful draw when measured frame headroom is at least the queue's configured slice. Supply a real RAF elapsed time; if omitted, queued work is skipped (fail-safe). It does not create RAF, modify choreography, or claim GPU timing unless the host supplies a measured value. Use this adapter OR the standalone `createRenderLoopBridge` path, not both, to avoid duplicate frame instrumentation.


## Unified P0 composition (preferred when both existing systems are present)

When the game already has both `FrameProfiler`/`FrameWorkQueue` and the WebGL/event probes, use `createUnifiedP0PerformanceBridge`. It composes the two layers around one host-owned draw and deliberately disables the inner probe's second prewarm queue; only the existing `FrameWorkQueue` is allowed to schedule background work.

```js
const p0 = createUnifiedP0PerformanceBridge({
  renderer, profiler, workQueue,
  targetFrameMs: 1000 / 30,
  onReport: report => devHud?.show(report),
  readSystemMetrics: () => ({
    shadowUpdates: shadowSystem.updateCount,
    reflectionUpdates: waterSystem.reflectionUpdateCount,
    particleCount: particles.activeCount
  })
});

function animate(timestamp) {
  requestAnimationFrame(animate);
  const frameStart = performance.now();
  updateWorld();
  const morphActive = dragonMorphController.isActive();
  p0.renderFrame(scene, camera, {
    timestamp,
    morphActive,
    frameElapsedMs: performance.now() - frameStart,
    // For EffectComposer, pass draw: () => composer.render().
    // The callback must perform the complete draw exactly once.
    draw: () => composer ? composer.render() : renderer.render(scene, camera),
    meta: { scene: 'sanctuary' },
    hostMetrics: { gpuMs: lastCompletedGpuTimerQueryMs }
  });
}
```

For accurate queue admission after the draw, pass `readFrameElapsedMs: () => performance.now() - frameStart` in the options when the host can measure the completed RAF work at that point. If the reading is unavailable or throws, the adapter fails closed and does not flush background jobs. During morph, the existing work queue is paused; no texture decode/upload or other queued work should be enqueued by the morph path itself. Wrap an existing morph lifecycle with `beginTransient('dragon-morph')` / `endTransient(token)` if a named duration is needed; do not change the choreography.

The report intentionally separates:
- host `FrameProfiler` frame phases and transient tags;
- WebGL renderer counters, CPU draw duration, optional asynchronous GPU timer-query samples and bounded event durations;
- owner-supplied shadow/reflection/particle counters.

This is an integration adapter, not a live-game integration. The actual game RAF must call it before its performance numbers can describe gameplay. GPU timer queries are not guaranteed on every device; renderer memory counters are object counts, not VRAM bytes. Do not interpret them as exact VRAM or GC telemetry.
