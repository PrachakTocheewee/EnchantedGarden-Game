import test from 'node:test';
import assert from 'node:assert/strict';
import { createNativeWaterCreaturesStage } from '../../src/ecosystem/native-stage.mjs';

function fixture() {
  const calls = [];
  const make = (name, value) => { calls.push([name, value]); return value; };
  const factories = {
    createKoiSwim: (options) => make('koi-create', {
      fish: [{ id: 'koi-1', x: 1, y: -.5, z: 2, heading: 0, owned: true }],
      update: (dt) => { calls.push(['koi-update', dt]); return [{ id: 'koi-1', x: 1, y: -.5, z: 2, heading: 0, owned: true }]; },
    }),
    createKoiMicroLibrary: () => make('micro-create', {
      apply: (material, kind) => { calls.push(['micro-apply', kind]); return true; },
      dispose: () => calls.push(['micro-dispose']),
    }),
    nativeBettaAnchors: (habitat) => { calls.push(['betta-anchors', habitat]); return Array.from({ length: 16 }, (_, i) => ({ id: i })); },
    buildNativeBettas: (_T, _scene, anchors, options) => make('betta-build', {
      count: anchors.length, update: (t) => calls.push(['betta-update', t]),
      dispose: () => calls.push(['betta-dispose']),
    }),
    createFaunaMotion: () => make('fauna-create', {
      update: (t) => { calls.push(['fauna-update', t]); return [{ x: 2, y: 0, z: 3, species: 'frog' }]; },
    }),
    buildImpactPoints: (_T, _scene, options) => make('falls-build', {
      update: (t, settings) => calls.push(['falls-update', t, settings]),
      dispose: () => calls.push(['falls-dispose']),
    }),
  };
  const binders = {
    bindKoi: () => ({ update: (pose) => calls.push(['koi-pose', pose]), dispose: () => calls.push(['koi-handle-dispose']) }),
    bindFauna: () => ({ update: (pose) => calls.push(['fauna-pose', pose]), dispose: () => calls.push(['fauna-handle-dispose']) }),
    bindWaterMaterials: (_material, kind, meta) => calls.push(['water-material', kind, meta]),
  };
  const waterOptics = {
    attach: (context) => calls.push(['optics-attach', context.depthUnits]),
    detach: () => calls.push(['optics-detach']),
  };
  return { calls, factories, binders, waterOptics };
}

test('composes the existing native module factories once and forwards frame updates', () => {
  const f = fixture(), habitat = { pond: { x: 0, z: 0, rx: 10, rz: 8, level: 0 }, depthAt() {}, flowAt() {}, clearanceAt() {} };
  const stage = createNativeWaterCreaturesStage({
    THREE: {}, scene: {}, bettaHabitat: habitat, waterOptics: f.waterOptics,
    binders: f.binders, factories: f.factories, worldScale: 2,
    waterMaterials: [{ material: {}, kind: 'skin', uvConvention: 'body-u-length-v-wrap' }],
  });
  assert.equal(f.calls.filter((x) => x[0] === 'koi-create').length, 1);
  assert.equal(f.calls.find((x) => x[0] === 'betta-build')[1].count, 16);
  assert.ok(f.calls.some((x) => x[0] === 'optics-attach' && x[1] === 'metres'));
  assert.equal(stage.update({ deltaSeconds: 1 / 60, elapsedSeconds: 1, quality: 'Medium' }), true);
  assert.ok(f.calls.some((x) => x[0] === 'koi-pose' && x[1].x === 2));
  assert.ok(f.calls.some((x) => x[0] === 'betta-update' && x[1] === 1));
  assert.ok(f.calls.some((x) => x[0] === 'fauna-update' && x[1] === 1));
  assert.ok(f.calls.some((x) => x[0] === 'falls-update' && x[1] === 1));
  assert.equal(stage.dispose(), true);
  assert.equal(stage.dispose(), false);
  assert.equal(f.calls.filter((x) => x[0] === 'betta-dispose').length, 1);
  assert.equal(f.calls.filter((x) => x[0] === 'falls-dispose').length, 1);
  assert.equal(f.calls.filter((x) => x[0] === 'micro-dispose').length, 1);
});

test('requires a renderer-owned water optics runtime instead of treating GLSL as executable', () => {
  const f = fixture();
  assert.throws(() => createNativeWaterCreaturesStage({
    THREE: {}, scene: {}, bettaHabitat: {}, binders: f.binders, factories: f.factories,
  }), /waterOptics runtime/);
});

test('rolls back constructed native resources when bridge binding fails', () => {
  const f = fixture();
  f.binders.bindFauna = () => { throw new Error('fauna bind failed'); };
  assert.throws(() => createNativeWaterCreaturesStage({
    THREE: {}, scene: {}, bettaHabitat: {}, waterOptics: f.waterOptics,
    binders: f.binders, factories: f.factories,
  }), /fauna bind failed/);
  assert.equal(f.calls.filter((x) => x[0] === 'betta-dispose').length, 1);
  assert.equal(f.calls.filter((x) => x[0] === 'falls-dispose').length, 1);
  assert.equal(f.calls.filter((x) => x[0] === 'micro-dispose').length, 1);
});
