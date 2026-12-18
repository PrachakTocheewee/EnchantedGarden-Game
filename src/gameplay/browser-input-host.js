/** 
 * Optional DOM event binding for the engine-neutral gameplay runtime.
 *
 * Bind to the renderer-owned canvas/surface. The host still owns focus,
 * touch-stick UI and rendering; this helper only forwards browser events.
 * Touch Pointer Events are translated into the runtime's multi-touch camera
 * API so one-finger orbit and two-finger pinch work on iOS/Android as well.
 * No global DOM access occurs at import time.
 */
const MOVEMENT_CODES = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
  "Space", "ShiftLeft", "ShiftRight"
]);

export function bindGameplayBrowserInput({
  runtime,
  element,
  windowRef = element?.ownerDocument?.defaultView,
  documentRef = element?.ownerDocument,
  shouldHandle = () => true
} = {}) {
  if (!runtime || !element?.addEventListener || !element?.removeEventListener) {
    throw new TypeError("A gameplay runtime and event-capable renderer element are required");
  }

  let disposed = false;
  const removers = [];
  const touchPointers = new Map();
  const listen = (target, type, handler, options) => {
    if (!target?.addEventListener) return;
    target.addEventListener(type, handler, options);
    removers.push(() => target.removeEventListener(type, handler, options));
  };
  const touchSnapshot = () => [...touchPointers].map(([id, point]) => ({ id, ...point }));

  const onKeyDown = event => {
    if (!shouldHandle(event) || !MOVEMENT_CODES.has(event.code)) return;
    if (event.code === "Space" || event.code.startsWith("Arrow")) event.preventDefault?.();
    runtime.keyDown(event.code);
  };
  const onKeyUp = event => {
    // Always release a key that may have been pressed while the game had focus.
    // Focus can move to an overlay/control before keyup; gating this on
    // shouldHandle would leave movement or sprint latched until blur.
    if (MOVEMENT_CODES.has(event.code)) runtime.keyUp(event.code);
  };
  const onBlur = () => {
    touchPointers.clear();
    runtime.cancelTransientInput();
  };
  const onVisibility = () => {
    if (documentRef?.visibilityState === "hidden") onBlur();
  };
  const onPointerDown = event => {
    if (!shouldHandle(event) || (event.button !== undefined && event.button !== 0)) return;
    try { element.setPointerCapture?.(event.pointerId); } catch { /* capture can race browser cancellation */ }
    const id = event.pointerId ?? 0;
    if (event.pointerType === "touch") {
      touchPointers.set(id, { x: event.clientX, y: event.clientY });
      runtime.touchStart(touchSnapshot());
      return;
    }
    runtime.pointerDown({ id, x: event.clientX, y: event.clientY, button: event.button ?? 0 });
  };
  const onPointerMove = event => {
    if (!shouldHandle(event)) return;
    const id = event.pointerId ?? 0;
    if (event.pointerType === "touch" && touchPointers.has(id)) {
      touchPointers.set(id, { x: event.clientX, y: event.clientY });
      runtime.touchMove(touchSnapshot());
      return;
    }
    runtime.pointerMove({ id, x: event.clientX, y: event.clientY });
  };
  const finishPointer = (event, canceled = false) => {
    const id = event.pointerId ?? 0;
    if (touchPointers.has(id)) {
      touchPointers.delete(id);
      if (canceled) {
        touchPointers.clear();
        runtime.touchCancel();
      } else {
        runtime.touchEnd(touchSnapshot());
      }
      return;
    }
    if (canceled) runtime.pointerCancel(id);
    else runtime.pointerUp(id);
  };
  // End/cancel events must release an already captured gesture even if focus
  // changed after pointerdown. finishPointer is idempotent for unknown IDs.
  const onPointerUp = event => finishPointer(event);
  const onPointerCancel = event => finishPointer(event, true);
  const onLostPointerCapture = event => finishPointer(event, true);
  const onWheel = event => {
    if (!shouldHandle(event)) return;
    event.preventDefault?.();
    runtime.wheel(event.deltaY);
  };

  listen(windowRef, "keydown", onKeyDown);
  listen(windowRef, "keyup", onKeyUp);
  listen(windowRef, "blur", onBlur);
  // Page lifecycle suspension (including iOS Safari BFCache) must not retain
  // movement keys or an active pointer gesture when the scene is restored.
  listen(windowRef, "pagehide", onBlur);
  listen(documentRef, "visibilitychange", onVisibility);
  listen(element, "pointerdown", onPointerDown);
  listen(element, "pointermove", onPointerMove);
  listen(element, "pointerup", onPointerUp);
  listen(element, "pointercancel", onPointerCancel);
  listen(element, "lostpointercapture", onLostPointerCapture);
  listen(element, "wheel", onWheel, { passive: false });

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const remove of removers.splice(0).reverse()) remove();
    touchPointers.clear();
    runtime.cancelTransientInput();
  }

  return Object.freeze({ dispose, get disposed() { return disposed; } });
}
