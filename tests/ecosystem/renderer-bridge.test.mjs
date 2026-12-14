import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterCreaturesRendererBridge } from './renderer-bridge.mjs';
function fixture() {
  const calls = [];
  const systems = {
    koiSwim: { fish: [{ id: 'k1', x: 1, y: -1, z: 2, heading: 0, owned: true }], update: (dt) => { calls.push(['koi', dt]); return systems.koiSwim.fish; } },
    koiMicrodetail: { apply: (material, kind) => { calls.push(['detail', kind]); return !material.normalMap; } },
    betta: { update: (t) => calls.push(['betta', t]), dispose: () => calls.push(['betta-dispose']) },
    fauna: { update: (t) => { calls.push(['fauna', t]); return [{ x: 3, y: 0, z: 4, species: 'frog' }]; } },
    waterfall: { update: (t, settings) => calls.push(['waterfall', t, settings]), dispose: () => calls.push(['waterfall-dispose']) },
    waterOptics: { attach: (ctx) => calls.push(['optics-attach', ctx.worldScale]), detach: () => calls.push(['optics-detach']) },
  };
  const binders = {
    bindKoi: (fish) => ({ update: (pose) => calls.push(['koi-pose', fish.id, pose]), dispose: () => calls.push(['koi-handle-dispose']) }),
    bindFauna: () => ({ update: (pose) => calls.push(['fauna-pose', pose]), dispose: () => calls.push(['fauna-handle-dispose']) }),
    bindWaterMaterials: () => {},
  };
  return { systems, binders, calls };
}
test('connects existing systems and converts metres only at renderer boundary', () => {
  const f = fixture();
  const bridge = createWaterCreaturesRendererBridge({ ...f, worldScale: 2, waterMaterials: [{ material: {}, kind: 'skin' }] });
  bridge.update({ deltaSeconds: 1 / 60, elapsedSeconds: 1, quality: 'Medium' });
  const koiPose = f.calls.find((x) => x[0] === 'koi-pose')[2];
  const faunaPose = f.calls.find((x) => x[0] === 'fauna-pose')[1];
  assert.deepEqual([koiPose.x, koiPose.y, koiPose.z], [2, -2, 4]);
  assert.deepEqual([faunaPose.x, faunaPose.y, faunaPose.z], [6, 0, 8]);
  assert.ok(f.calls.some((x) => x[0] === 'betta' && x[1] === 1));
  assert.ok(f.calls.some((x) => x[0] === 'waterfall' && x[2].quality === 'Medium'));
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
test('dispose is idempotent and does not dispose the shared koi detail library', () => {
  const f = fixture();
  const bridge = createWaterCreaturesRendererBridge(f);
  bridge.dispose(); bridge.dispose();
  assert.equal(f.calls.filter((x) => x[0] === 'optics-detach').length, 1);
  assert.equal(f.calls.filter((x) => x[0] === 'betta-dispose').length, 1);
  assert.equal(f.calls.some((x) => x[0] === 'detail-dispose'), false);
});
