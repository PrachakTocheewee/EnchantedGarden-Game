# Gameplay runtime integration contract

This folder is a renderer-independent gameplay slice. It does not create scene
objects, character meshes, terrain, UI, persistence services, or network
connections. Keep the approved garden renderer and character/dragon art owned
by the environment team.

## Current entry point

Use `createGameplayRuntime` from `runtime-adapter.js` for new integration.
The older `player-controller.mjs` / `readGameplayInput` API is retained for
compatibility tests only; do not mix its method names with the current runtime.

## Required renderer adapters

`world.moveCapsule({ position, displacement, radius, height })` must return
`{ position: { x, y, z }, grounded, hitCeiling? }`. It is authoritative for
terrain, walls, gates, pond banks and other collision geometry. Coordinates
and capsule dimensions use the existing scene's world units (metres in the
approved valley layout); do not scale the player or terrain inside this module.

Optional `cameraRig`:
- `setOrbit({ yaw, pitch, distance, target })` applies the camera pose.
- `resolveDistance({ target, yaw, pitch, desiredDistance, minDistance,
  maxDistance })` should raycast/spherecast from target toward the desired
  camera position and return the unobstructed distance. It may return a value
  below the preferred zoom minimum when an obstacle is close. The controller
  clamps the result to a small safety distance and never changes the saved
  desired zoom.

## Host wiring

Create the runtime with the renderer-owned collision/camera adapters, then
bind `bindGameplayBrowserInput({ runtime, element })` to the renderer surface.
Call `runtime.tick(deltaSeconds)` once per animation frame. Feed the returned
state to the existing renderer; this module never writes transforms itself.

Keyboard: WASD / arrows, Shift to sprint, Space to jump. Mouse drag orbits and
wheel zooms. Touch pointer drag orbits; two touch pointers pinch-zoom. A virtual
stick may call `runtime.setMoveInput({ forward, strafe, sprint, jumpPressed })`.
Call `runtime.cancelTransientInput()` on host interruptions and dispose both
the browser binding and runtime when the scene is torn down.

Fullscreen is host-injected through `host.requestFullscreen` and
`host.exitFullscreen`; reset calls the initial spawn and synchronizes the
camera immediately. Browser fullscreen capability varies by browser and
embedding context.

## Verification boundary

Run `npm test` at repository root. The gameplay tests cover the pure controller,
input normalization, camera gesture routing, browser event binding, fullscreen
delegation and collision/camera adapter contracts. They do not prove integration
with the actual Three.js terrain, real browser compatibility, visual quality,
or frame rate. Those require the renderer and browser/device QA gate.

No character or dragon design is included or implied by this contract.
