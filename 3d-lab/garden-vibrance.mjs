// V37: relative garden-only vibrance. Preserve V36 +20 as the neutral look.
export const GARDEN_VIBRANCE_BASE = 20;
export const GARDEN_VIBRANCE_MIN = -50;
export const GARDEN_VIBRANCE_MAX = 50;
export function clampVibrance(value) {
  if (value == null || value === '' || !Number.isFinite(Number(value))) return 0;
  return Math.max(GARDEN_VIBRANCE_MIN, Math.min(GARDEN_VIBRANCE_MAX, Math.round(Number(value))));
}
export function toLegacyVibrance(relative) {
  return GARDEN_VIBRANCE_BASE + clampVibrance(relative);
}
export function fromLegacyVibrance(absolute) {
  if (absolute == null || absolute === '' || !Number.isFinite(Number(absolute))) return 0;
  return clampVibrance(Number(absolute) - GARDEN_VIBRANCE_BASE);
}
export function formatVibrance(relative) {
  const value = clampVibrance(relative);
  return (value > 0 ? '+' : '') + value + '%';
}
// Renderer callback must accept absolute percent (-30..70) without legacy range
// clamping and affect garden vegetation only, not water, koi or sky.
export function bindGardenVibrance({slider, label, reset, applyGarden, storage = null, key = 'garden.vibrance.relative.v1', legacyValue = null}) {
  if (!slider || !label || !reset || typeof applyGarden !== 'function') throw new TypeError('Missing garden vibrance controls');
  let saved = null;
  try { saved = storage?.getItem(key) ?? null; } catch {}
  let relative = saved === null ? fromLegacyVibrance(legacyValue) : clampVibrance(saved);
  slider.min = String(GARDEN_VIBRANCE_MIN);
  slider.max = String(GARDEN_VIBRANCE_MAX);
  slider.step = '1';
  reset.textContent = 'Reset to 0%';
  function set(value) {
    relative = clampVibrance(value);
    slider.value = String(relative);
    label.textContent = formatVibrance(relative);
    slider.setAttribute('aria-valuetext', formatVibrance(relative));
    applyGarden(toLegacyVibrance(relative));
    try { storage?.setItem(key, String(relative)); } catch {}
    return relative;
  }
  const onInput = () => set(slider.value);
  const onReset = () => set(0);
  slider.addEventListener('input', onInput);
  reset.addEventListener('click', onReset);
  set(relative);
  return {set, get value(){return relative;}, dispose(){slider.removeEventListener('input', onInput);reset.removeEventListener('click', onReset);}};
}
