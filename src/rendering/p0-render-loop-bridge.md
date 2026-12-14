# P0 render-loop bridge integration

Status: adapter and Node tests exist; this is an integration contract, not proof that the current game loop is wired.

## Minimal hook

Keep the existing RAF, scene, camera, controls and dragon animation unchanged. Create the bridge once after the WebGLRenderer and existing prewarm queue are ready:

```js
import { createRenderLoopBridge } from './p0-render-loop-bridge.mjs';

const diagnostics = createRenderLoopBridge({
  renderer,
  prewarmQueue,
  onReport(report) {
    // Send to a developer-only HUD or bounded in-memory recorder.
    // Do not console.log every frame or persist player data.
    performanceHud?.update(report);
  }
});

function animate(timestamp) {
  requestAnimationFrame(animate);
  const morphActive = dragonMorphController.isActive();
  controls.update();
  diagnostics.renderFrame(scene, camera, { timestamp, morphActive });
}
requestAnimationFrame(animate);

// On renderer teardown:
diagnostics.dispose();
```

Do not call renderer.render separately after this hook; the bridge calls it exactly once.

## Captured evidence

- RAF interval distributions, split into normal and morph phases: median/P95/P99/worst.
- Synchronous CPU time around renderer.render.
- Three.js renderer.info draw calls, triangles, points/lines, texture and geometry counts.
- Program count when renderer.info.programs is exposed; texture-count delta.
- Optional non-blocking WebGL2 EXT_disjoint_timer_query_webgl2 timing, separated by phase.
- Optional non-standard performance.memory.usedJSHeapSize when the browser exposes it.
- Prewarm queue backlog; queue work is suppressed during morph.

## Important limits

RAF interval includes scheduling/compositor effects and is not CPU or GPU time. CPU render duration excludes animation/update work performed before the hook. GPU timing is asynchronous, may be unavailable, and disjoint samples are discarded. renderer.info.memory is object counts, not VRAM bytes. Program count is not shader compile duration. JS heap is not a GC event trace and is not available in all browsers. Texture-count delta does not measure upload bytes or upload stalls. Particle count is not directly reported unless represented in renderer.info or separately instrumented.

For full P0 diagnosis, add bounded event markers around morph start/end, shader compile callbacks, texture upload callbacks and particle-system counts at the owning systems; do not monkey-patch Three.js internals. Compare the same camera path, resolution, quality preset and device before/after. Record device/GPU/driver and warm-up duration. Do not claim 30 FPS or a morph fix until measured on the user's Ryzen 5 3550H / GTX 1650 4GB / 16GB / 1080p machine.

## Safety

The bridge does not change materials, lighting, shadows, reflections, dragon model, choreography or scene composition. It does not create network traffic, storage, telemetry or deployment. Keep reports developer-only and sample no more often than needed.
