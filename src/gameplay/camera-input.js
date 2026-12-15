/**
 * Device-neutral camera gesture adapter for the gameplay controller.
 *
 * Feed normalized pointer/touch samples from the host UI; this module never
 * reads DOM globals or installs listeners. Apply returned orbit/zoom deltas
 * to controller.orbit(dx, dy) and controller.zoom(delta).
 */
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function createCameraInput({ sensitivity = 0.004, wheelScale = 0.01, pinchScale = 0.012 } = {}) {
  let activePointer = null;
  let lastTouch = new Map();
  let lastPinchDistance = 0;

  function pointerDown({ id = 0, x = 0, y = 0, button = 0 } = {}) {
    if (button !== 0) return false;
    activePointer = { id, x: finite(x), y: finite(y) };
    return true;
  }

  function pointerMove({ id = 0, x = 0, y = 0 } = {}) {
    if (!activePointer || activePointer.id !== id) return { orbitX: 0, orbitY: 0 };
    const nextX = finite(x), nextY = finite(y);
    const delta = { orbitX: nextX - activePointer.x, orbitY: nextY - activePointer.y };
    activePointer = { id, x: nextX, y: nextY };
    return delta;
  }

  function pointerUp(id = 0) {
    if (activePointer?.id !== id) return false;
    activePointer = null;
    return true;
  }

  function wheel(deltaY) {
    return { zoom: clamp(finite(deltaY) * wheelScale, -1.5, 1.5) };
  }

  function touchStart(touches = []) {
    lastTouch = new Map(touches.map(t => [t.id, { x: finite(t.x), y: finite(t.y) }]));
    lastPinchDistance = distanceOfTwo(lastTouch);
  }

  function touchMove(touches = []) {
    const current = new Map(touches.map(t => [t.id, { x: finite(t.x), y: finite(t.y) }]));
    let result = { orbitX: 0, orbitY: 0, zoom: 0 };
    if (current.size === 1 && lastTouch.size === 1) {
      const [id, point] = current.entries().next().value;
      const previous = lastTouch.get(id);
      if (previous) {
        result.orbitX = point.x - previous.x;
        result.orbitY = point.y - previous.y;
      }
    } else if (current.size >= 2 && lastTouch.size >= 2) {
      const nextDistance = distanceOfTwo(current);
      if (lastPinchDistance > 0 && nextDistance > 0) {
        // Pinch outward zooms in (negative camera distance); inward zooms out.
        result.zoom = clamp((lastPinchDistance - nextDistance) * pinchScale, -1.5, 1.5);
      }
      lastPinchDistance = nextDistance;
    }
    lastTouch = current;
    return result;
  }

  function touchEnd(touches = []) {
    lastTouch = new Map(touches.map(t => [t.id, { x: finite(t.x), y: finite(t.y) }]));
    lastPinchDistance = distanceOfTwo(lastTouch);
  }

  function clear() {
    activePointer = null;
    lastTouch.clear();
    lastPinchDistance = 0;
  }

  function distanceOfTwo(points) {
    if (points.size < 2) return 0;
    const [a, b] = [...points.values()].slice(0, 2);
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  return Object.freeze({ pointerDown, pointerMove, pointerUp, wheel, touchStart, touchMove, touchEnd, clear });
}

/** Apply a gesture result to the existing engine-agnostic controller. */
export function applyCameraGesture(controller, gesture = {}) {
  if (!controller || typeof controller.orbit !== "function" || typeof controller.zoom !== "function") {
    throw new TypeError("A player controller with orbit() and zoom() is required");
  }
  const x = finite(gesture.orbitX), y = finite(gesture.orbitY), zoom = finite(gesture.zoom);
  if (x || y) controller.orbit(x, y);
  if (zoom) controller.zoom(zoom);
  return controller.getState?.();
}
