import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterCreaturesSystemAdapters } from '../../src/ecosystem/system-adapters.mjs';

function fixture() {
  const calls = [];
  return {
    calls,
    koiSwim: { fish: [{ id: 'koi-1' }], update: (dt) => { calls.push(['koi', dt]); return []; } },
    koiMicrodetail: { apply: (material, kind) => { calls.push(['micro', kind]); return true; } },
    bettaRenderer: { update: (t) => calls.push(['betta', t]), dispose: () => calls.push(['betta-dispose']) },
    faunaMotion: { update: (t) => { calls.push(['fauna', t]); return []; } },
    waterfallRenderer: { update: (t, settings) => calls.push(['falls', t, settings]), dispose: () => calls.push(['falls-dispose']) },
    waterOptics: { attach: (ctx) => calls.push(['optics-attach', ctx]), detach: () => calls.push(['optics-detach']) },
  };
}
test('adapts the existing native systems without changing their simulation ownership', () => {
  const f = fixture();
  const a = createWaterCreaturesSystemAdapters(f);
  assert.equal(a.koiSwim.fish, f.koiSwim.fish);
  a.koiSwim.update(1 / 60);
  a.koiMicrodetail.apply({}, 'skin');
  a.betta.update(2);
  a.fauna.update(2);
  a.waterfall.update(2, { quality: 'Medium' });
  a.waterOptics.attach({ worldScale: 1 });
  assert.deepEqual(f.calls.map((x) => x[0]), ['koi', 'micro', 'betta', 'fauna', 'falls', 'optics-attach']);
  assert.equal(a.koiSwim.fish[0].id, 'koi-1');
});
test('does not dispose scene-owned renderers unless ownership is explicit', () => {
  const f = fixture();
  const a = createWaterCreaturesSystemAdapters(f);
  a.betta.dispose(); a.waterfall.dispose(); a.dispose();
  assert.equal(f.calls.some((x) => x[0].endsWith('-dispose')), false);
  assert.equal(a.disposed, true);
  assert.throws(() => a.fauna.update(3), /disposed/);
});
test('disposes only explicitly owned renderers once', () => {
  const f = fixture();
  const a = createWaterCreaturesSystemAdapters({ ...f, ownsBettaRenderer: true, ownsWaterfallRenderer: true });
  a.dispose(); a.dispose();
  assert.equal(f.calls.filter((x) => x[0] === 'betta-dispose').length, 1);
  assert.equal(f.calls.filter((x) => x[0] === 'falls-dispose').length, 1);
});
test('requires an actual water optics runtime, not just a shader path', () => {
  const f = fixture();
  assert.throws(() => createWaterCreaturesSystemAdapters({ ...f, waterOptics: null }), /waterOptics/);
});
