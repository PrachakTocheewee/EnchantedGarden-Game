import test from 'node:test';import assert from 'node:assert/strict';
import {patchGarden,patchNavigation} from '../tools/stage-v36-navigation-budget.mjs';
const old='camera.position.x+=x;camera.position.z+=z;controls.target.x+=x;controls.target.z+=z;invalidate();return true;';
test('camera changes request a render but do not invalidate world shadows',()=>{
 const s='const nav={invalidate:invalidateShadows,limits:()=>30};if(e.persisted)return;disposedEnvironment=true;\nfunction changeLight(){invalidateShadows();}';
 const next=patchGarden(s);assert.match(next,/nav=\{invalidate,limits/);assert.match(next,/changeLight\(\)\{invalidateShadows\(\)/);assert.match(next,/if\(e.persisted\)return;clearInterval\(clockTimer\)/);
});
test('clamped camera does not schedule a render',()=>{
 const fn=new Function('camera','controls','invalidate','x','z',patchNavigation(old));
 const camera={position:{x:30,z:30}},controls={target:{x:30,z:30}};let calls=0;const invalid=()=>calls++;
 assert.equal(fn(camera,controls,invalid,0,0),false);assert.equal(calls,0);
 assert.equal(fn(camera,controls,invalid,-.1,0),true);assert.equal(calls,1);assert.equal(camera.position.x,29.9);assert.equal(controls.target.x,29.9);
});
test('patch refuses ambiguous or absent anchor',()=>{assert.throws(()=>patchNavigation(''));assert.throws(()=>patchNavigation(old+old));assert.throws(()=>patchGarden(''));});
