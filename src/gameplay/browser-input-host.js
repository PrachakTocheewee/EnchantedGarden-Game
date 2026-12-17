/**
 * Optional DOM event binding for the engine-neutral gameplay runtime.
 *
 * Bind to the renderer-owned canvas/surface. The host still owns focus,
 * touch-stick UI and rendering; this helper only forwards browser events.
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
  const listen = (target, type, handler, options) => {
    if (!target?.addEventListener) return;
    target.addEventListener(type, handler, options);
    removers.push(() => target.removeEventListener(type, handler, options));
  };

  const onKeyDown = event => {
    if (!shouldHandle(event) || !MOVEMENT_CODES.has(event.code)) return;
    if (event.code === "Space" || event.code.startsWith("Arrow")) event.preventDefault?.();
    runtime.keyDown(event.code);
  };
  const onKeyUp = event => {
    if (shouldHandle(event) && MOVEMENT_CODES.has(event.code)) runtime.keyUp(event.code);
  };
  const onBlur = () => runtime.cancelTransientInput();
  const onVisibility = () => {
    if (documentRef?.visibilityState === "hidden") onBlur();
  };
  const onPointerDown = event => {
    if (!shouldHandle(event)) return;
    if (event.button !== undefined && event.button !== 0) return;
    element.setPointerCapture?.(event.pointerId);
    runtime.pointerDown({ id: event.pointerId ?? 0, x: event.clientX, y: event.clientY, button: event.button ?? 0 });
  };
  const onPointerMove = event => {
    if (!shouldHandle(event)) return;
    runtime.pointerMove({
    id: event.pointerId ?? 0, x: event.clientX, y: event.clientY
    });
  };
  const onPointerUp = event => {
    if (shouldHandle(event)) runtime.pointerUp(event.pointerId ?? 0);
  };
  const onPointerCancel = event => {
    if (shouldHandle(event)) runtime.pointerCancel(event.pointerId ?? 0);
  };
  const onWheel = event => {
    if (!shouldHandle(event)) return;
    event.preventDefault?.();
    runtime.wheel(event.deltaY);
  };

  listen(windowRef, "keydown", onKeyDown);
  listen(windowRef, "keyup", onKeyUp);
  listen(windowRef, "blur", onBlur);
  listen(documentRef, "visibilitychange", onVisibility);
  listen(element, "pointerdown", onPointerDown);
  listen(element, "pointermove", onPointerMove);
  listen(element, "pointerup", onPointerUp);
  listen(element, "pointercancel", onPointerCancel);
  listen(element, "wheel", onWheel, { passive: false });

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const remove of removers.splice(0).reverse()) remove();
    runtime.cancelTransientInput();
  }

  return Object.freeze({ dispose, get disposed() { return disposed; } });
}
