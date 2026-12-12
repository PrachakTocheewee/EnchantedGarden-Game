import test from 'node:test';
import assert from 'node:assert/strict';
import {naturalLightProfile,gardenLightDirection} from '../patches/v36/natural-light-profile.js';
test('daylight remains bounded and preserves original field contract',()=>{
 for(let a=-90;a<=90;a++){
  const p=naturalLightProfile(a);assert.deepEqual(Object.keys(p),['direct','ambient','exposure','warmth','shafts']);
  assert.ok(Object.values(p).every(Number.isFinite));assert.ok(p.direct>=.12&&p.direct<=2.77&&p.ambient>=.56&&p.ambient<=.71&&p.shafts<=.12);
 }
});
test('moonlit direct light is distinct without brighter ambient or exposure',()=>{
 const moon=naturalLightProfile(-20,true,true),dark=naturalLightProfile(-20,true,false);
 assert.ok(moon.direct>dark.direct);assert.ok(moon.direct<1&&moon.ambient<.47&&dark.ambient<.47);assert.equal(moon.exposure,1.02);assert.equal(dark.exposure,1.02);
});
test('direction is normalized and invalid inputs preserve fallback',()=>{
 for(const v of [[1,-1,0],[0,1,0],[5,.01,4]]){const p=gardenLightDirection(v,[0,1,0]);assert.ok(Math.abs(Math.hypot(...p)-1)<1e-10&&p[1]>0);}
 assert.deepEqual(gardenLightDirection([0,0,0],[0,1,0]),[0,1,0]);
});
