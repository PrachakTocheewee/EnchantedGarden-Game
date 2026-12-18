# Graphics P0 instrumentation adapter

This branch-only utility is deliberately renderer-agnostic. It does not change scene
appearance, dragon geometry, morph choreography, quality settings, or public builds.

## Render-loop hook

Create one profiler alongside the existing renderer and call `record` once per
animation frame. Time the existing update/render block with the same monotonic clock:

```js
const profiler = createFrameProfiler();
let frameStart = performance.now();
// existing scene update and renderer.render(...)
profiler.record({
  timestamp: performance.now(),
  cpuFrameMs: performance.now() - frameStart,
  renderer,
  morph: dragonMorphIsActive
});
```

Wrap the existing morph trigger with `beginMorph()` / `endMorph()`. Do not move,
replace, or schedule the morph itself. Mark shader compilation, texture upload,
allocation and GC events at the code sites that actually perform them; the adapter
does not infer those events. If a timer-query GPU measurement is available, pass
its completed value as `gpuFrameMs`; never label CPU submission time as GPU time.

## Expensive render maintenance

Register optional shadow/reflection refresh callbacks with
`createRenderMaintenance`, then call `tick()` from the existing loop. Choose
intervals only after same-device visual comparison. This helper is opt-in and does
not itself reduce quality or alter the refresh cadence.

## Metrics and limitations

The rolling report exposes frame-time median/P95/P99/worst, morph-only timings,
Three.js `renderer.info.render.calls/triangles` and `renderer.info.memory`
geometry/texture counts. Shader compile, texture upload, allocations and GC are
explicit event counters because browser APIs do not provide reliable universal
per-frame values for them. GPU timing requires a supported asynchronous timer query
integration in the host renderer.

No V36/V37 render loop or complete scene renderer is present on this task branch,
so this commit is an integration-ready adapter, not a claim of integrated profiling,
FPS improvement, morph freeze removal, or GTX 1650 validation. Real before/after
measurements must use the same machine, 1080p viewport, camera path, quality preset,
day/night state and morph sequence. Report device/driver, median/P95/P99/worst frame
time and GPU time where available. The user's reported 14 FPS remains a report, not
a benchmark captured by this module.
