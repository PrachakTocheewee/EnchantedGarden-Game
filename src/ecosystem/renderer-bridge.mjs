/**
 * Renderer bridge for the existing water/creature systems.
 * Creates no fish, fauna, water FX, geometry or materials: the scene owner
 * supplies existing instances and renderer-specific binders.
 * Authored positions are metres; worldScale converts them at renderer boundary.
 */
const REQUIRED = Object.freeze({
  koiSwim: ['update', 'fish'], koiMicrodetail: ['apply'],
  betta: ['update', 'dispose'], fauna: ['update'], waterfall: ['update', 'dispose'],
  waterOptics: ['attach', 'detach'],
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
function releaseHandles(handles) {
  const errors = [];
  for (const handle of handles) {
    try { handle?.dispose?.(); } catch (error) { errors.push(error); }
  }
  handles.length = 0;
  return errors;
}
function throwCleanupErrors(errors, message) {
  if (errors.length === 1) throw errors[0];
  if (errors.length > 1) throw new AggregateError(errors, message);
}
/** Bind/unbind by stable source index; a null binder result never shifts indices. */
function syncHandles(sources, handles, binder, context) {
  if (!Array.isArray(sources)) throw new TypeError('ecosystem source update must return an array');
  while (handles.length > sources.length) handles.pop()?.dispose?.();
  for (let i = 0; i < sources.length; i++) {
    if (i >= handles.length) handles.push(null);
    if (handles[i] === null) handles[i] = binder(sources[i], i, context) ?? null;
  }
}
/**
 * systems: existing koiSwim, koiMicrodetail, betta, fauna, waterfall, waterOptics.
 * binders: bindKoi(fish,index,context), bindFauna(pose,index,context),
 *          bindWaterMaterials(material,kind,meta).
 * waterMaterials are renderer-owned {material,kind:'skin'|'fin',uvConvention} records.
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
  let disposed = false, attachAttempted = false, lastTime = -Infinity;
  const koiHandles = [], faunaHandles = [];
  const context = { worldScale: scale, units: 'metres' };
  try {
    syncHandles(systems.koiSwim.fish, koiHandles, binders.bindKoi, context);
    const initialFauna = systems.fauna.update(0);
    syncHandles(initialFauna, faunaHandles, binders.bindFauna, context);
    // Apply microdetail only after verifying the source UV convention.
    // Preserve pigment, vertex colours and pre-existing material maps.
    for (const entry of waterMaterials) {
      if (!entry?.material || !['skin', 'fin'].includes(entry.kind)) continue;
      const expectedUV = entry.kind === 'skin' ? 'body-u-length-v-wrap' : 'fin-u-ray-v-root-edge';
      const uvVerified = entry.uvConvention === expectedUV;
      const applied = uvVerified ? systems.koiMicrodetail.apply(entry.material, entry.kind) : false;
      binders.bindWaterMaterials(entry.material, entry.kind, {
        applied, uvVerified, expectedUV, worldScale: scale, units: 'metres',
      });
    }
    // Mark the attempt before calling user code: attach() may partially mutate
    // renderer state and then throw, so rollback must still call detach().
    attachAttempted = true;
    systems.waterOptics.attach({ ...waterContext, ...context, depthUnits: 'metres',
      opticsSource: '3d-lab/shaders/sanctuary-water-optics.glsl' });
  } catch (error) {
    const cleanupErrors = [];
    for (const handles of [koiHandles, faunaHandles]) {
      try { releaseHandles(handles); } catch (cleanupError) { cleanupErrors.push(cleanupError); }
    }
    if (attachAttempted) {
      try { systems.waterOptics.detach(); } catch (cleanupError) { cleanupErrors.push(cleanupError); }
    }
    if (cleanupErrors.length) throw new AggregateError([error, ...cleanupErrors],
      'ecosystem bridge initialization failed and rollback was incomplete');
    throw error;
  }
  function update({ deltaSeconds, elapsedSeconds, quality = 'High', morphActive = false,
    windX = 0, windZ = 0, pixelScale, light, lod = {} } = {}) {
    if (disposed) return false;
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0 || !Number.isFinite(elapsedSeconds)) {
      throw new RangeError('bridge update requires finite non-negative deltaSeconds and elapsedSeconds');
    }
    if (elapsedSeconds < lastTime) throw new RangeError('elapsedSeconds must be monotonic');
    lastTime = elapsedSeconds;
    // Native koi simulation owns locomotion; the existing morph controller remains authoritative.
    const koi = systems.koiSwim.update(deltaSeconds);
    syncHandles(koi, koiHandles, binders.bindKoi, context);
    for (let i = 0; i < koi.length; i++) {
      const pose = koi[i], handle = koiHandles[i];
      if (handle?.update) handle.update({
        x: pose.x * scale, y: pose.y * scale, z: pose.z * scale,
        heading: pose.heading, pitch: pose.pitch, roll: pose.roll,
        speed: pose.speed, phase: pose.phase, finPhase: pose.finPhase,
        swimOwned: pose.owned !== false, morphOwned: pose.owned === false,
        depthMeters: Number.isFinite(pose.depth) ? pose.depth * scale : undefined,
      });
      handle?.setLOD?.(lod.koi ?? 'auto');
    }
    systems.betta.update(elapsedSeconds);
    const poses = systems.fauna.update(elapsedSeconds);
    syncHandles(poses, faunaHandles, binders.bindFauna, context);
    for (let i = 0; i < poses.length; i++) {
      const pose = poses[i], handle = faunaHandles[i];
      handle?.update?.({ ...pose, x: pose.x * scale, y: pose.y * scale, z: pose.z * scale });
      handle?.setLOD?.(lod.fauna ?? 'auto');
    }
    systems.waterfall.update(elapsedSeconds, { quality, morph: morphActive, windX, windZ, pixelScale, light });
    return true;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    const errors = [];
    if (attachAttempted) {
      attachAttempted = false;
      try { systems.waterOptics.detach(); } catch (error) { errors.push(error); }
    }
    errors.push(...releaseHandles(koiHandles), ...releaseHandles(faunaHandles));
    try { systems.betta.dispose(); } catch (error) { errors.push(error); }
    try { systems.waterfall.dispose(); } catch (error) { errors.push(error); }
    throwCleanupErrors(errors, 'ecosystem bridge disposal was incomplete');
  }
  return Object.freeze({ update, dispose, get disposed() { return disposed; }, worldScale: scale });
}
