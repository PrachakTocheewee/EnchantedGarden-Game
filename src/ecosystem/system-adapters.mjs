/**
 * Adapts the existing sanctuary modules to renderer-bridge.mjs.
 * This file creates no scene objects and owns no source systems by default.
 * The caller must pass a real runtime water-optics adapter; the GLSL file alone
 * is shader source, not an attach/detach implementation.
 */
function requireMethods(name, value, methods) {
  const missing = methods.filter((method) => typeof value?.[method] !== 'function');
  if (missing.length) throw new TypeError(`ecosystem adapters: ${name} missing ${missing.join(', ')}`);
}
function ownedDisposer(name, value, owned) {
  if (!owned) return () => false;
  requireMethods(name, value, ['dispose']);
  let disposed = false;
  return () => {
    if (disposed) return false;
    disposed = true;
    value.dispose();
    return true;
  };
}

/**
 * Inputs are instances returned by the existing modules:
 * - koiSwim: createKoiSwim(...)
 * - koiMicrodetail: createKoiMicroLibrary(THREE, ...)
 * - bettaRenderer: buildNativeBettas(...) or an equivalent existing renderer
 * - faunaMotion: createFaunaMotion(...)
 * - waterfallRenderer: buildImpactPoints(...) or an equivalent existing renderer
 * - waterOptics: renderer-owned attach/detach implementation for the sanctuary
 * Disposal is opt-in because these objects may be shared by the scene owner.
 */
export function createWaterCreaturesSystemAdapters({
  koiSwim, koiMicrodetail, bettaRenderer, faunaMotion, waterfallRenderer,
  waterOptics, ownsBettaRenderer = false, ownsWaterfallRenderer = false,
} = {}) {
  requireMethods('koiSwim', koiSwim, ['update']);
  if (!Array.isArray(koiSwim.fish)) throw new TypeError('ecosystem adapters: koiSwim.fish must be an array');
  requireMethods('koiMicrodetail', koiMicrodetail, ['apply']);
  requireMethods('bettaRenderer', bettaRenderer, ['update']);
  requireMethods('faunaMotion', faunaMotion, ['update']);
  requireMethods('waterfallRenderer', waterfallRenderer, ['update']);
  requireMethods('waterOptics', waterOptics, ['attach', 'detach']);

  const disposeBetta = ownedDisposer('bettaRenderer', bettaRenderer, ownsBettaRenderer);
  const disposeWaterfall = ownedDisposer('waterfallRenderer', waterfallRenderer, ownsWaterfallRenderer);
  let disposed = false;
  const ensureLive = () => {
    if (disposed) throw new Error('ecosystem adapters are disposed');
  };
  const adapters = {
    koiSwim: Object.freeze({
      fish: koiSwim.fish,
      update(deltaSeconds) { ensureLive(); return koiSwim.update(deltaSeconds); },
    }),
    koiMicrodetail: Object.freeze({
      apply(material, kind) { ensureLive(); return koiMicrodetail.apply(material, kind); },
    }),
    betta: Object.freeze({
      update(seconds) { ensureLive(); return bettaRenderer.update(seconds); },
      dispose() { return disposeBetta(); },
    }),
    fauna: Object.freeze({
      update(seconds) { ensureLive(); return faunaMotion.update(seconds); },
    }),
    waterfall: Object.freeze({
      update(seconds, settings) { ensureLive(); return waterfallRenderer.update(seconds, settings); },
      dispose() { return disposeWaterfall(); },
    }),
    waterOptics: Object.freeze({
      attach(context) { ensureLive(); return waterOptics.attach(context); },
      detach() { return waterOptics.detach(); },
    }),
    dispose() {
      if (disposed) return false;
      disposed = true;
      // Bridge normally owns the lifecycle. This method only releases systems
      // explicitly marked as owned by this adapter factory.
      disposeBetta();
      disposeWaterfall();
      return true;
    },
    get disposed() { return disposed; },
  };
  return Object.freeze(adapters);
}
