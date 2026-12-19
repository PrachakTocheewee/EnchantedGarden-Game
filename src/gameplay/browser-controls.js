/**
 * Browser event adapter for the engine-agnostic gameplay controller.
 * The renderer owns the canvas and collision world; this module only binds
 * input events and never creates scene objects or changes visual assets.
 */
const KEY_CODES = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown",
  "ArrowLeft", "ArrowRight", "Space", "ShiftLeft", "ShiftRight"
]);

export function bindBrowserControls({
  target,
  canvas,
  input,
  player,
  orbitSensitivity = 0.004,
  wheelSensitivity = 0.0015
} = {}) {
  if (!target?.addEventListener || !target?.removeEventListener) {
    throw new TypeError("target event listener host is required");
  }
  if (!canvas?.addEventListener || !canvas?.removeEventListener) {
    throw new TypeError("canvas event listener host is required");
  }
  if (!input?.keyDown || !input?.keyUp || !input?.clear) {
    throw new TypeError("gameplay input state is required");
  }
  if (!player?.orbit || !player?.zoom) {
    throw new TypeError("player camera controls are required");
  }

  let activePointer = null;
  let previousX = 0;
  let previousY = 0;
  let disposed = false;

  const onKeyDown = event => {
    if (KEY_CODES.has(event.code)) {
      input.keyDown(event.code);
      if (event.code === "Space") event.preventDefault?.();
    }
  };
  const onKeyUp = event => {
    if (KEY_CODES.has(event.code)) input.keyUp(event.code);
  };
  const onBlur = () => {
    activePointer = null;
    input.clear();
  };
  const onPointerDown = event => {
    if (event.isPrimary === false || (event.button !== undefined && event.button !== 0)) return;
    activePointer = event.pointerId ?? 1;
    previousX = Number.isFinite(event.clientX) ? event.clientX : 0;
    previousY = Number.isFinite(event.clientY) ? event.clientY : 0;
    canvas.setPointerCapture?.(activePointer);
  };
  const onPointerMove = event => {
    if (activePointer === null || (event.pointerId ?? 1) !== activePointer) return;
    const x = Number.isFinite(event.clientX) ? event.clientX : previousX;
    const y = Number.isFinite(event.clientY) ? event.clientY : previousY;
    player.orbit(x - previousX, y - previousY, orbitSensitivity);
    previousX = x;
    previousY = y;
  };
  const endPointer = event => {
    if (activePointer === null || (event.pointerId ?? 1) !== activePointer) return;
    const pointer = activePointer;
    activePointer = null;
    if (canvas.hasPointerCapture?.(pointer)) canvas.releasePointerCapture?.(pointer);
  };
  const onWheel = event => {
    if (!Number.isFinite(event.deltaY)) return;
    player.zoom(event.deltaY * wheelSensitivity);
    event.preventDefault?.();
  };

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", onBlur);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  canvas.addEventListener("lostpointercapture", endPointer);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  return Object.freeze({
    /** Forward a normalized virtual joystick/button snapshot from touch UI. */
    setTouch(snapshot) {
      if (disposed) return;
      input.setTouch?.(snapshot);
    },
    /** Feed the shared input snapshot to the controller from the game loop. */
    read() {
      if (disposed) return { forward: 0, strafe: 0, sprint: false, jumpPressed: false };
      return input.snapshot();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      onBlur();
      target.removeEventListener("keydown", onKeyDown);
      target.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("blur", onBlur);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endPointer);
      canvas.removeEventListener("pointercancel", endPointer);
      canvas.removeEventListener("lostpointercapture", endPointer);
      canvas.removeEventListener("wheel", onWheel);
    }
  });
}
