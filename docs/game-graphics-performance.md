# Graphics P0 instrumentation adapter

Branch-only integration helpers. They do not own RAF, change scene appearance,
dragon geometry/choreography, or alter public builds.

## Preferred: connect the existing FrameProfiler and FrameWorkQueue

`src/rendering/p0-existing-profiler-adapter.mjs` wraps the already-existing
`FrameProfiler` and `FrameWorkQueue`. It creates no second sampler or RAF loop.

```js
import { createExistingProfilerAdapter } from './rendering/p0-existing-profiler-adapter.mjs';

const graphicsAdapter = createExistingProfilerAdapter({
  profiler: existingFrameProfiler,
  workQueue: existingFrameWorkQueue,
  renderer,
  targetFrameMs: 1000 / 30
});

// In the existing RAF callback; include scene update + draw in render().
graphicsAdapter.renderFrame({
  render() {
    updateExistingScene(delta);
    composer ? composer.render() : renderer.render(scene, camera);
  },
  morphActive: existingDragonMorphIsActive,
  // Capture this AFTER the render block from the host's RAF timestamp.
  readFrameElapsedMs: () => performance.now() - rafFrameStart,
  hostMetrics: readAvailableHostMetrics()
});
```

Call `beginTransient('dragon-morph')` / `endTransient(token)` around the
existing morph interval only; do not move or reschedule the animation. The adapter
pauses queued background work during morph and only flushes a slice when the
fresh post-draw RAF measurement leaves enough headroom. If no fresh elapsed-time
reader is supplied, the caller-provided `frameElapsedMs` is used.

## Optional render-loop diagnostics bridge

`src/rendering/p0-render-loop-bridge.mjs` is a separate opt-in bridge when the
existing render call can be wrapped directly. It reports RAF intervals, CPU render
time, Three.js draw calls/triangles, geometry/texture counts, shader-program
count, morph event durations, queued prewarm work and optional asynchronous GPU
timer-query results. Supply `draw` to wrap an existing composer/post-process pass
without issuing a second renderer draw. Use `markEvent` / `beginEvent` /
`endEvent` at real shader compile, texture upload, allocation, GC, shadow,
reflection and particle update sites; these costs cannot be reliably inferred
from generic browser APIs.

GPU time is only reported when a supported asynchronous timer query completes.
CPU submission time is not GPU time. Browser heap data is optional and
browser-specific. Shadow/reflection cadence and quality remain host decisions;
these adapters do not silently reduce visual quality.

## Acceptance and limitations

Run the existing Node tests:
- `node --test tests/rendering/p0-existing-profiler-adapter.test.mjs`
- `node --test tests/rendering/p0-render-loop-bridge.test.mjs`

No V36/V37 scene render loop is integrated on this task branch. Therefore these
modules and their unit tests are integration scaffolding, not proof of integrated
profiling, FPS improvement, morph freeze removal, or GTX 1650 validation.

Capture before/after on the same device, driver, 1080p viewport, camera path,
quality preset, day/night state and exact morph sequence. Report median/P95/P99
and worst frame time, morph-only frame-time distribution, draw calls, triangles,
GPU time where supported, texture/geometry counts, shader programs and explicit
event durations. User-reported 14 FPS remains a report, not a benchmark measured
by this code. Target 30 FPS minimum (33.3 ms), aim 45-60 FPS, and investigate
morph frames above 100 ms; targets are not achieved until measured.
