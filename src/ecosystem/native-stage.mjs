/**
 * Concrete staging composition for the existing 3d-lab ecosystem modules.
 * Does not create koi/fauna duplicates: it instantiates the existing source
 * systems once, then passes them through the renderer bridge.
 *
 * The scene owner must provide the V36 betta habitat samplers, real renderer
 * binders, and a runtime water-optics attach/detach implementation. The GLSL
 * shader file alone is intentionally not treated as a runtime adapter.
 */
import { createKoiSwim } from '../../3d-lab/koi-native-swim.mjs';
import { createKoiMicroLibrary } from '../../3d-lab/koi-microdetail.mjs';
import { nativeBettaAnchors } from '../../3d-lab/native-betta-habitat.mjs';
import { buildNativeBettas } from '../../3d-lab/native-betta-renderer.mjs';
import { createFaunaMotion } from '../../3d-lab/sanctuary-fauna-motion.mjs';
import { buildImpactPoints } from '../../3d-lab/waterfall-impact-fx.mjs';
import { createWaterCreaturesSystemAdapters } from './system-adapters.mjs';
import { createWaterCreaturesRendererBridge } from './renderer-bridge.mjs';

const nativeFactories = Object.freeze({
  createKoiSwim, createKoiMicroLibrary, nativeBettaAnchors,
  buildNativeBettas, createFaunaMotion, buildImpactPoints,
});

function requireFunction(name, value) {
  if (typeof value !== 'function') throw new TypeError(name + ' must be a function');
}
function requireObject(name, value) {
  if (!value || typeof value !== 'object') throw new TypeError(name + ' is required');
}

/**
 * bettaHabitat is the existing V36 contract:
 * { pond, depthAt(x,z), flowAt(x,z), clearanceAt(x,z), ...optional limits }.
 * binders are the real scene renderer's bindKoi/bindFauna/bindWaterMaterials.
 */
export function createNativeWaterCreaturesStage({
  THREE, scene, bettaHabitat, waterOptics, binders,
  waterMaterials = [], layout, quality = 'Medium', worldScale = 1,
  waterContext = null, koiOptions = {}, faunaOptions = {},
  waterfallOptions = {}, factories = nativeFactories,
} = {}) {
  requireObject('THREE', THREE);
  requireObject('scene', scene);
  requireObject('bettaHabitat', bettaHabitat);
  requireObject('waterOptics runtime', waterOptics);
  requireObject('binders', binders);
  requireObject('factories', factories);
  for (const name of Object.keys(nativeFactories)) requireFunction('factories.' + name, factories[name]);
  if (!Array.isArray(waterMaterials)) throw new TypeError('waterMaterials must be an array');

  let koiMicrodetail, bettaRenderer, waterfallRenderer, adapters, bridge;
  let disposed = false;
  try {
    // Each native simulation/renderer is constructed once and remains the
    // owner of its own motion. The bridge only forwards poses and LOD.
    const koiSwim = factories.createKoiSwim({ ...(layout ? { layout } : {}), ...koiOptions });
    koiMicrodetail = factories.createKoiMicroLibrary(THREE);
    const anchors = factories.nativeBettaAnchors(bettaHabitat);
    bettaRenderer = factories.buildNativeBettas(THREE, scene, anchors, { quality });
    const faunaMotion = factories.createFaunaMotion(layout);
    waterfallRenderer = factories.buildImpactPoints(THREE, scene, { ...(layout ? { layout } : {}), ...waterfallOptions });
    adapters = createWaterCreaturesSystemAdapters({
      koiSwim, koiMicrodetail, bettaRenderer, faunaMotion, waterfallRenderer,
      waterOptics, ownsBettaRenderer: true, ownsWaterfallRenderer: true,
    });
    bridge = createWaterCreaturesRendererBridge({
      systems: adapters, binders, worldScale, waterMaterials, waterContext,
    });
  } catch (error) {
    const cleanupErrors = [];
    try { bridge?.dispose(); } catch (e) { cleanupErrors.push(e); }
    if (adapters) {
      try { adapters.dispose(); } catch (e) { cleanupErrors.push(e); }
    } else {
      try { bettaRenderer?.dispose?.(); } catch (e) { cleanupErrors.push(e); }
      try { waterfallRenderer?.dispose?.(); } catch (e) { cleanupErrors.push(e); }
    }
    try { koiMicrodetail?.dispose?.(); } catch (e) { cleanupErrors.push(e); }
    if (cleanupErrors.length) throw new AggregateError([error, ...cleanupErrors],
      'native ecosystem stage failed and rollback was incomplete');
    throw error;
  }

  return Object.freeze({
    update(frame) {
      if (disposed) return false;
      return bridge.update(frame);
    },
    dispose() {
      if (disposed) return false;
      disposed = true;
      try { bridge.dispose(); }
      finally { koiMicrodetail.dispose?.(); adapters.dispose(); }
      return true;
    },
    get disposed() { return disposed; },
    worldScale: bridge.worldScale,
  });
}
