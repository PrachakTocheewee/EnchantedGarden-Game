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

function isTextEntryTarget(target) {
  if (!target) return false;
  const tagName = String(target.tagName ?? "").toUpperCase();
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") return true;
  if (target.isContentEditable === true) return true;
  return Boolean(target.closest?.('input, textarea, select, [contenteditable="true"], [role="textbox"]'));
}

export function bindGameplayBrowserInput({
  runtime,
  element,
  windowRef = element?.ownerDocument?.defaultView,
  documentRef = element?.ownerDocument,
  shouldHandle = () => true,
  manageTouchAction = true
} = {}) {
  if (!runtime || !element?.addEventListener || !element?.removeEventListener) {
    throw new TypeError("A gameplay runtime and event-capable renderer element are required");
  }

  let disposed = false;
  const removers = [];
  const capturedPointers = new Set();
  const activePointers = new Set();
  const previousTouchAction = element.style?.touchAction;
  const ownsTouchAction = Boolean(manageTouchAction && element.style);
  if (ownsTouchAction) element.style.touchAction = "none";
  const touchPointers = new Map();
  const listen = (target, type, handler, options) => {
    if (!target?.addEventListener) return;
    target.addEventListener(type, handler, options);
    removers.push(() => target.removeEventListener(type, handler, options));
  };
  const touchSnapshot = () => [...touchPointers].map(([id, point]) => ({ id, ...point }));

  function releaseCapture(id) {
    if (!capturedPointers.delete(id)) return;
    try {
      if (element.hasPointerCapture?.(id) !== false) element.releasePointerCapture?.(id);
    } catch { /* capture may already have been released by the browser */ }
  }

  function releaseAllCaptures() {
    // Clear active gesture ownership before releasePointerCapture can emit a
    // synchronous lostpointercapture event.
    activePointers.clear();
    touchPointers.clear();
    for (const id of [...capturedPointers]) releaseCapture(id);
  }

  const onKeyDown = event => {
    if (!shouldHandle(event) || isTextEntryTarget(event.target) || !MOVEMENT_CODES.has(event.code)) return;
    if (event.code === "Space" || event.code.startsWith("Arrow")) event.preventDefault?.();
    runtime.keyDown(event.code);
  };
  const onKeyUp = event => {
    if (MOVEMENT_CODES.has(event.code)) runtime.keyUp(event.code);
  };
  const onBlur = () => {
    releaseAllCaptures();
    runtime.cancelTransientInput();
  };
  const onVisibility = () => {
    if (documentRef?.visibilityState === "hidden") onBlur();
  };
  const onPointerDown = event => {
    if (!shouldHandle(event) || (event.button !== undefined && event.button !== 0)) return;
    const id = event.pointerId ?? 0;
    try {
      element.setPointerCapture?.(id);
      if (typeof element.setPointerCapture === "function") capturedPointers.add(id);
    } catch { /* capture can race browser cancellation */ }
    if (event.pointerType === "touch") {
      touchPointers.set(id, { x: event.clientX, y: event.clientY });
      runtime.touchStart(touchSnapshot());
      return;
    }
    activePointers.add(id);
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
    if (activePointers.has(id)) runtime.pointerMove({ id, x: event.clientX, y: event.clientY });
  };
  const finishPointer = (event, canceled = false) => {
    const id = event.pointerId ?? 0;
    if (touchPointers.has(id)) {
      touchPointers.delete(id);
      releaseCapture(id);
      if (canceled) {
        touchPointers.clear();
        runtime.touchCancel();
      } else {
        runtime.touchEnd(touchSnapshot());
      }
      return;
    }
    // Browsers may dispatch lostpointercapture after pointerup. Treat that
    // late notification as a no-op rather than canceling a newer gesture.
    if (!activePointers.delete(id)) return;
    releaseCapture(id);
    if (canceled) runtime.pointerCancel(id);
    else runtime.pointerUp(id);
  };
  const onPointerUp = event => finishPointer(event);
  const onPointerCancel = event => finishPointer(event, true);
  const onLostPointerCapture = event => {
    const id = event.pointerId ?? 0;
    // A pointer id can be reused by a new gesture before a delayed capture-loss
    // notification is delivered. If the element currently owns that id again,
    // the notification belongs to the previous gesture and must be ignored.
    if (element.hasPointerCapture?.(id) === true) return;
    finishPointer(event, true);
  };
  const onWheel = event => {
    if (!shouldHandle(event)) return;
    event.preventDefault?.();
    runtime.wheel(event.deltaY);
  };

  listen(windowRef, "keydown", onKeyDown);
  listen(windowRef, "keyup", onKeyUp);
  listen(windowRef, "blur", onBlur);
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
    releaseAllCaptures();
    if (ownsTouchAction) element.style.touchAction = previousTouchAction ?? "";
    runtime.cancelTransientInput();
  }

  return Object.freeze({ dispose, get disposed() { return disposed; } });
}
