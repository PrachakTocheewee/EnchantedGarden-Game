import test from 'node:test';
import assert from 'node:assert/strict';
import {valley,pondRadius} from '../3d-lab/valley-600-layout.mjs';
import {createImpactFX,impactBudgets} from '../3d-lab/waterfall-impact-fx.mjs';
test('all quality tiers use bounded reusable buffers and finite values',()=>{
 const fx=createImpactFX(),p=fx.foam.position,m=fx.mist.position;
 for(const quality of ['Low','Medium','High'])for(const t of [0,1,4,120,600]){
 const r=fx.update(t,{quality});assert.equal(r.foam.count,impactBudgets[quality].foam);assert.equal(r.mist.count,impactBudgets[quality].mist);
 assert.equal(r.foam.position,p);assert.equal(r.mist.position,m);
 for(const a of [r.foam,r.mist])for(let i=0;i<a.count;i++){assert.ok(a.alpha[i]>=0&&a.alpha[i]<=1);assert.ok(a.size[i]>0);assert.ok(a.position.slice(i*3,i*3+3).every(Number.isFinite));}
 }
});
test('visible foam stays inside pond; mist remains above impact water',()=>{
 const fx=createImpactFX();for(let t=0;t<30;t+=.7){const r=fx.update(t);for(let i=0;i<r.foam.count;i++){const k=i*3,p=r.foam.position;if(r.foam.alpha[i]>0)assert.ok(pondRadius(p[k],p[k+2])<1);assert.ok(Math.abs(p[k+1]-.018)<1e-6);}for(let i=0;i<r.mist.count;i++)assert.ok(r.mist.position[i*3+1]>=valley.pond.level);}
});
test('morph mode reduces particle count without changing stable prefix',()=>{
 const fx=createImpactFX();const a=fx.update(17,{quality:'High'}),prefix=a.foam.position.slice(0,96*3);
 const b=fx.update(17,{quality:'High',morph:true});assert.equal(b.foam.count,96);assert.equal(b.mist.count,48);assert.ok(prefix.every((v,i)=>v===b.foam.position[i]));
 assert.equal(fx.update(17,{quality:'High'}).foam.count,384);
});
test('same seed and time produce identical effect positions',()=>{const a=createImpactFX({seed:123}).update(4),b=createImpactFX({seed:123}).update(4);assert.ok(a.mist.position.every((v,i)=>v===b.mist.position[i]));});
