import test from 'node:test';import assert from 'node:assert/strict';
import {koiScaleRelief,koiFinRelief,koiMicroMaps,createKoiMicroLibrary} from '../3d-lab/koi-microdetail.mjs';
test('staggered scales tile around body and fade at nose and peduncle',()=>{
 for(let i=0;i<=100;i++){const u=i/100;assert.ok(Math.abs(koiScaleRelief(u,.123)-koiScaleRelief(u,1.123))<1e-10);}
 assert.equal(koiScaleRelief(0,.45),0);assert.equal(koiScaleRelief(1,.45),0);
 assert.ok(koiScaleRelief(.5,.5)>0);
});
test('fin rays fade at attachment, normal and roughness maps contain detail',()=>{
 assert.equal(koiFinRelief(.2,0),0);
 for(const kind of ['skin','fin']){
 const m=koiMicroMaps(kind,{width:64,height:32});assert.equal(m.normal.length,8192);assert.equal(m.roughness.length,8192);
 assert.ok(m.normal.some((v,i)=>i%4===0&&v!==128));assert.ok(new Set(m.roughness.filter((v,i)=>i%4===0)).size>5);
 for(let i=0;i<m.normal.length;i+=4){const x=m.normal[i]/127.5-1,y=m.normal[i+1]/127.5-1,z=m.normal[i+2]/127.5-1;assert.ok(Math.abs(Math.hypot(x,y,z)-1)<.015);}
 }
});
test('shared cache, preserves original pigment and avoids overwriting existing maps',()=>{
 class Texture{dispose(){this.disposed=true;}}
 const T={DataTexture:Texture},lib=createKoiMicroLibrary(T,{width:32,height:16}),pigment={};
 const a={map:pigment,color:0xff0000},b={map:pigment},existing={normalMap:{}};
 assert.ok(lib.apply(a,'skin'));assert.ok(lib.apply(b,'skin'));assert.equal(a.normalMap,b.normalMap);
 assert.equal(a.map,pigment);assert.equal(a.color,0xff0000);assert.equal(lib.apply(existing,'skin'),false);
 const f=lib.get('fin');assert.ok(f.normalMap!==a.normalMap);lib.dispose();assert.ok(a.normalMap.disposed&&f.normalMap.disposed);
});
