import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterCreaturesRendererBridge } from '../../src/ecosystem/renderer-bridge.mjs';
function fixture() {
  const calls = [];
  const systems = {
    koiSwim: { fish: [{ id: 'k1', x: 1, y: -1, z: 2, heading: 0, owned: true }], update: (dt) => { calls.push(['koi', dt]); return systems.koiSwim.fish; } },
    koiMicrodetail: { apply: (material, kind) => { calls.push(['detail', kind]); return !material.normalMap; } },
    betta: { update: (t) => calls.push(['betta', t]), dispose: () => calls.push(['betta-dispose']) },
    fauna: { update: (t) => { calls.push(['fauna', t]); return [{ x: 3, y: 0, z: 4, species: 'frog' }]; } },
    waterfall: { update: (t, settings) => calls.push(['waterfall', t, settings]), dispose: () => calls.push(['waterfall-dispose']) },
    waterOptics: { attach: (ctx) => calls.push(['optics-attach', ctx.worldScale, ctx.depthUnits]), detach: () => calls.push(['optics-detach']) },
  };
  const binders = {
    bindKoi: (fish) => ({ update: (pose) => calls.push(['koi-pose', fish.id, pose]), setLOD: (lod) => calls.push(['koi-lod', lod]), dispose: () => calls.push(['koi-handle-dispose']) }),
    bindFauna: () => ({ update: (pose) => calls.push(['fauna-pose', pose]), setLOD: (lod) => calls.push(['fauna-lod', lod]), dispose: () => calls.push(['fauna-handle-dispose']) }),
    bindWaterMaterials: (material, kind, meta) => calls.push(['material-contract', kind, meta]),
  };
  return { systems, binders, calls };
}
test('connects existing systems and converts metres only at renderer boundary', () => {
  const f = fixture();
  const bridge = createWaterCreaturesRendererBridge({ ...f, worldScale: 2, waterMaterials: [{ material: {}, kind: 'skin', uvConvention: 'body-u-length-v-wrap' }] });
  bridge.update({ deltaSeconds: 1 / 60, elapsedSeconds: 1, quality: 'Medium', lod: { koi: 'near', fauna: 'mid' } });
  const koiPose = f.calls.find((x) => x[0] === 'koi-pose')[2];
  const faunaPose = f.calls.find((x) => x[0] === 'fauna-pose')[1];
  assert.deepEqual([koiPose.x, koiPose.y, koiPose.z], [2, -2, 4]);
  assert.deepEqual([faunaPose.x, faunaPose.y, faunaPose.z], [6, 0, 8]);
  assert.ok(f.calls.some((x) => x[0] === 'koi-lod' && x[1] === 'near'));
  assert.ok(f.calls.some((x) => x[0] === 'fauna-lod' && x[1] === 'mid'));
  assert.ok(f.calls.some((x) => x[0] === 'betta' && x[1] === 1));
  assert.ok(f.calls.some((x) => x[0] === 'waterfall' && x[2].quality === 'Medium'));
  assert.ok(f.calls.some((x) => x[0] === 'optics-attach' && x[2] === 'metres'));
  bridge.dispose();
  assert.equal(bridge.disposed, true);
});
test('rejects missing systems and invalid time without stepping', () => {
  const f = fixture();
  assert.throws(() => createWaterCreaturesRendererBridge({ systems: {}, binders: f.binders }), /missing/);
  const bridge = createWaterCreaturesRendererBridge(f);
  assert.throws(() => bridge.update({ deltaSeconds: -1, elapsedSeconds: 1 }), /finite/);
  bridge.dispose();
});
test('skips microdetail when the material UV contract is not verified', () => {
  const f = fixture();
  const bridge = createWaterCreaturesRendererBridge({ ...f, waterMaterials: [{ material: {}, kind: 'fin', uvConvention: 'unknown' }] });
  assert.equal(f.calls.some((x) => x[0] === 'detail'), false);
  assert.equal(f.calls.find((x) => x[0] === 'material-contract')[2].uvVerified, false);
  bridge.dispose();
});
test('dispose is idempotent and releases only explicitly-owned renderer handles', () => {
  const f = fixture();
  const bridge = createWaterCreaturesRendererBridge(f);
  bridge.dispose(); bridge.dispose();
  assert.equal(f.calls.filter((x) => x[0] === 'optics-detach').length, 1);
  assert.equal(f.calls.filter((x) => x[0] === 'betta-dispose').length, 1);
});

test('preserves source indices when a renderer binder declines an instance', () => {
  const f = fixture(), seen = [];
  f.binders.bindKoi = (fish) => fish.id === 'k1' ? null : ({
    update: (pose) => seen.push(['koi', fish.id, pose.x]),
  });
  f.binders.bindFauna = (pose, index) => index === 0 ? null : ({
    update: (next) => seen.push(['fauna', pose.species, next.x]),
  });
  // Two source objects make an index shift observable.
  f.systems.koiSwim.fish.push({ id: 'k2', x: 5, y: -1, z: 2, heading: 0, owned: true });
  const originalFauna = f.systems.fauna.update;
  f.systems.fauna.update = (t) => t === 0
    ? [{ x: 1, y: 0, z: 1, species: 'frog' }, { x: 7, y: 0, z: 8, species: 'turtle' }]
    : [{ x: 2, y: 0, z: 2, species: 'frog' }, { x: 9, y: 0, z: 10, species: 'turtle' }];
  const bridge = createWaterCreaturesRendererBridge(f);
  bridge.update({ deltaSeconds: 1 / 60, elapsedSeconds: 1 });
  assert.deepEqual(seen, [['koi', 'k2', 5], ['fauna', 'turtle', 9]]);
  bridge.dispose();
  f.systems.fauna.update = originalFauna;
});
