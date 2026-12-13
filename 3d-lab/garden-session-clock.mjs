/** Track active play independently of render FPS. Attach once per session.
 * Read elapsedMs() at save time and dispose() on scene teardown.
 * Call setPaused(true) for menus. Visibility changes preserve manual pause.
 */
export function createGardenSessionClock({
  page = document,
  now = () => performance.now(),
  initialMs = 0,
  paused = false,
} = {}) {
  if (!Number.isFinite(initialMs) || initialMs < 0) {
    throw new RangeError('Expected non-negative initial play time in milliseconds');
  }
  let total = initialMs;
  let last = now();
  let hidden = page.hidden;
  let disposed = false;

  function elapsedMs() {
    if (!disposed) {
      const current = Math.max(last, now());
      if (!hidden && !paused) total += current - last;
      last = current;
    }
    return Math.floor(total);
  }

  function onVisibilityChange() {
    elapsedMs();
    hidden = page.hidden;
  }

  page.addEventListener('visibilitychange', onVisibilityChange);
  return {
    elapsedMs,
    setPaused(value) {
      elapsedMs();
      paused = Boolean(value);
    },
    dispose() {
      if (!disposed) {
        elapsedMs();
        disposed = true;
        page.removeEventListener('visibilitychange', onVisibilityChange);
      }
      return elapsedMs();
    },
  };
}
