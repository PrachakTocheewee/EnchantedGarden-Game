/**
 * Renderer bridge for the existing water/creature systems.
 * Creates no fish, fauna, water FX, geometry or materials: the scene owner
 * supplies existing instances and renderer-specific binders.
 * Authored positions are metres; worldScale converts them at renderer boundary.
 */
const REQUIRED = Object.freeze({
  koiSwim: ['update', 'fish'], koiMicrodetail: ['apply'],
  betta: ['update', 'dispose'], fauna: ['update'],
  waterfall: ['update', 'dispose'], waterOptics: ['attach', 'detach'],
});
function assertSystem(name, value) {
  const missing = REQUIRED[name].filter((key) => value?.[key] == null ||
    (key !== 'fish' && typeof value[key] !== 'function'));
  if (missing.length) throw new TypeError(`ecosystem bridge: ${name} missing ${missing.join(', ')}`);
}
function finiteScale(value) {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError('worldScale must be > 0');
  return value;
}
/**
 * systems: existing koiSwim, koiMicrodetail, betta, fauna, waterfall, waterOptics.
 * binders: bindKoi(fish), bindFauna(pose,index), bindWaterMaterials(material,kind,meta).
 * waterMaterials are renderer-owned {material,kind:'skin'|'fin'} records.
 * waterContext is passed through to the renderer's optics adapter.
 */
export function createWaterCreaturesRendererBridge({
  systems, binders, worldScale = 1, waterMaterials = [], waterContext = null,
} = {}) {
  const scale = finiteScale(worldScale);
  if (!systems || !binders) throw new TypeError('systems and binders are required');
  for (const name of Object.keys(REQUIRED)) assertSystem(name, systems[name]);
  for (const name of ['bindKoi', 'bindFauna', 'bindWaterMaterials']) {
    if (typeof binders[name] !== 'function') throw new TypeError(`missing binder: ${name}`);
  }
  if (!Array.isArray(waterMaterials)) throw new TypeError('waterMaterials must be an array');
  let disposed = false, lastTime = -Infinity;
  const koiHandles = [], faunaHandles = [];
  // Preserve pigment, UVs, vertex colours and any existing material maps.
  for (const entry of waterMaterials) {
    if (!entry?.material || !['skin', 'fin'].includes(entry.kind)) continue;
    const applied = systems.koiMicrodetail.apply(entry.material, entry.kind);
    binders.bindWaterMaterials(entry.material, entry.kind, { applied, worldScale: scale });
  }
  for (const fish of systems.koiSwim.fish) {
    const handle = binders.bindKoi(fish, { worldScale: scale });
    if (handle) koiHandles.push(handle);
  }
  const initialFauna = systems.fauna.update(0);
  for (let i = 0; i < initialFauna.length; i++) {
    const handle = binders.bindFauna(initialFauna[i], i, { worldScale: scale });
    if (handle) faunaHandles.push(handle);
  }
  systems.waterOptics.attach({ ...waterContext, worldScale: scale });
  function update({ deltaSeconds, elapsedSeconds, quality = 'High', morphActive = false,
    windX = 0, windZ = 0, pixelScale, light } = {}) {
    if (disposed) return false;
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0 || !Number.isFinite(elapsedSeconds)) {
      throw new RangeError('bridge update requires finite non-negative deltaSeconds and elapsedSeconds');
    }
    if (elapsedSeconds < lastTime) throw new RangeError('elapsedSeconds must be monotonic');
    lastTime = elapsedSeconds;
    // Native koi simulation owns locomotion; the existing morph controller remains authoritative.
    const koi = systems.koiSwim.update(deltaSeconds);
    for (let i = 0; i < koi.length; i++) {
      const pose = koi[i], handle = koiHandles[i];
      if (handle?.update) handle.update({
        x: pose.x * scale, y: pose.y * scale, z: pose.z * scale,
        heading: pose.heading, pitch: pose.pitch, roll: pose.roll,
        speed: pose.speed, phase: pose.phase, finPhase: pose.finPhase,
        morphOwned: pose.owned === false,
      });
    }
    systems.betta.update(elapsedSeconds);
    const poses = systems.fauna.update(elapsedSeconds);
    for (let i = 0; i < poses.length; i++) {
      const pose = poses[i];
      faunaHandles[i]?.update?.({ ...pose, x: pose.x * scale, y: pose.y * scale, z: pose.z * scale });
    }
    systems.waterfall.update(elapsedSeconds, { quality, morph: morphActive, windX, windZ, pixelScale, light });
    return true;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    systems.waterOptics.detach();
    // Release bridge-created bindings and explicitly-owned renderers only.
    for (const handle of [...koiHandles, ...faunaHandles]) handle?.dispose?.();
    systems.betta.dispose();
    systems.waterfall.dispose();
  }
  return Object.freeze({ update, dispose, get disposed() { return disposed; }, worldScale: scale });
}
