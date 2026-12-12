import test from 'node:test';
import assert from 'node:assert/strict';
import {koiV37,signatureTreeLayout,environmentLight,riverDetail,riverScatter} from '../3d-lab/environment-v37.mjs';
test('12 unique koi, white and black solid, no dragon mutation',()=>{
 assert.equal(koiV37.length,12);assert.equal(new Set(koiV37.map(f=>f.id)).size,12);
 assert.deepEqual(koiV37.filter(f=>f.pattern==='solid').map(f=>f.id),['platinum','karasu']);
 for(const f of koiV37)assert.ok(f.scale>0&&f.fin>0&&f.depth>0);
});
test('signature trees flank gate and maple moves to former sakura',()=>{
 const t=signatureTreeLayout({gate:[0,0],side:[1,0],front:[0,1],oldSakura:[-5,2],oldMaple:[-2,0]});
 assert.ok(t.sakuraLeft.x<0&&t.sakuraRight.x>0);
 assert.equal(t.sakuraLeft.z,t.sakuraRight.z);assert.deepEqual(t.maple,{x:-5,z:2});
 assert.notEqual(t.sakuraLeft.seed,t.sakuraRight.seed);
});
test('natural light night is moon-driven without lanterns',()=>{
 const day=environmentLight({sunAltitude:55,moonAltitude:-5});
 const night=environmentLight({sunAltitude:-25,moonAltitude:55});
 const moonless=environmentLight({sunAltitude:-25,moonAltitude:-5});
 assert.ok(day.sunDirect>2&&day.sunVisible);
 assert.ok(night.moonVisible&&night.moonDirect>0&&night.sunDirect===0);
 assert.equal(moonless.moonDirect,0);assert.equal(night.lanterns,false);
 assert.ok(night.ambient<day.ambient&&night.naturalGlow===1);
});
test('river has visible bed, variable depth and reproducible scatter',()=>{
 for(let i=0;i<=20;i++){
  const v=i/20,p=riverDetail(.5,v);
  assert.ok(p.depth>riverDetail(0,v).depth&&p.depth>.025&&p.transmission>0);
 }
 const points=riverScatter(96);assert.equal(points.length,96);
 assert.deepEqual(points,riverScatter(96));assert.ok(new Set(points.map(p=>p.kind)).size>=5);
 assert.ok(points.every(p=>p.u>=0&&p.u<=1&&p.v>=0&&p.v<=1));
});
