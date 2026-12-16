/**
 * Host-neutral bridge between keyboard/touch/pointer events and the gameplay core.
 *
 * The host owns DOM listeners, the Three.js scene and collision implementation.
 * Call the returned methods from those listeners / the animation loop. This keeps
 * gameplay testable without introducing a renderer, DOM globals or new services.
 */
import { createInputState, createPlayerController, createGameplayActions } from "./player-controller.js";
import { createCameraInput, applyCameraGesture } from "./camera-input.js";

const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function createGameplayRuntime({
  world,
  cameraRig,
  initialPosition,
  config,
  host = {}
} = {}) {
  const controller = createPlayerController({ world, cameraRig, initialPosition, config });
  const input = createInputState();
  const camera = createCameraInput(host.cameraInput);
  const actions = createGameplayActions({
    requestFullscreen: host.requestFullscreen,
    exitFullscreen: host.exitFullscreen,
    resetPlayer: () => {
      input.clear();
      camera.clear();
      controller.reset(initialPosition);
      host.onReset?.(controller.getState());
    }
  });

  let disposed = false;

  function assertActive() {
    if (disposed) throw new Error("Gameplay runtime has been disposed");
  }

  function keyDown(code) { assertActive(); input.keyDown(code); }
  function keyUp(code) { assertActive(); input.keyUp(code); }

  // Virtual stick values are normalized [-1, 1]. A touch UI can feed these
  // continuously while a separate button sets sprint/jump.
  function setMoveInput(value) {
    assertActive();
    input.setTouch({
      forward: clamp(finite(value?.forward), -1, 1),
      strafe: clamp(finite(value?.strafe), -1, 1),
      sprint: Boolean(value?.sprint),
      jumpPressed: Boolean(value?.jumpPressed)
    });
  }

  function pointerDown(sample) { assertActive(); return camera.pointerDown(sample); }
  function pointerMove(sample) {
    assertActive();
    return applyCameraGesture(controller, camera.pointerMove(sample));
  }
  function pointerUp(id) { assertActive(); return camera.pointerUp(id); }
  function wheel(deltaY) {
    assertActive();
    return applyCameraGesture(controller, camera.wheel(deltaY));
  }
  function touchStart(touches) { assertActive(); camera.touchStart(touches); }
  function touchMove(touches) {
    assertActive();
    return applyCameraGesture(controller, camera.touchMove(touches));
  }
  function touchEnd(touches) { assertActive(); camera.touchEnd(touches); }

  function tick(deltaSeconds) {
    assertActive();
    const state = controller.update(input.snapshot(), deltaSeconds);
    host.onState?.(state);
    return state;
  }

  async function toggleFullscreen(isFullscreen) {
    assertActive();
    return actions.toggleFullscreen(Boolean(isFullscreen));
  }

  function reset() { assertActive(); return actions.reset(); }

  function dispose() {
    if (disposed) return;
    input.clear();
    camera.clear();
    disposed = true;
  }

  return Object.freeze({
    controller,
    keyDown, keyUp, setMoveInput,
    pointerDown, pointerMove, pointerUp, wheel,
    touchStart, touchMove, touchEnd,
    tick, toggleFullscreen, reset, dispose,
    get disposed() { return disposed; }
  });
}
