# P0 event probe integration

The event probe is an opt-in, bounded recorder for work that happens outside the renderer call. It never patches Three.js internals and creates no network traffic or persistent telemetry.

## Automatic events

The render-loop bridge records each morph interval using the supplied RAF timestamp and reports median/P95/P99/worst morph duration across the retained window. It continues to split frame intervals by normal and morph phase and suppresses prewarm queue work while morph is active.

## Owner instrumentation

Use the bridge hooks at the code that owns each operation:

```js
const token = diagnostics.beginEvent('shaderCompile', { program: 'dragon-morph' });
try {
  await compileDragonMorphVariant();
} finally {
  diagnostics.endEvent(token);
}

const upload = diagnostics.beginEvent('textureUpload', { texture: 'dragon-normal' });
try {
  uploadDragonNormalMap();
} finally {
  diagnostics.endEvent(upload);
}

diagnostics.markEvent('particleBudget', { active: activeParticleCount });
```

Suggested event names include `shaderCompile`, `textureUpload`, `particleBuild`, `reflectionUpdate`, `shadowUpdate`, and `gcLongTask`. The owning systems must emit these markers; the bridge does not infer compilation, upload bytes, garbage collection or particle counts.

The recorder keeps only the latest `eventCapacity` events (default 256). Duration summaries are computed over that retained window. Do not include customer/player identifiers or other personal data in event details.

## Limits

This module does not itself improve FPS. It makes morph duration and owner-reported transient work observable. Actual diagnosis still requires wiring the bridge into the exact V36 render loop, emitting owner events, and capturing the same device, camera, resolution and quality before/after. The event recorder is not evidence of measured game performance or visual acceptance.
