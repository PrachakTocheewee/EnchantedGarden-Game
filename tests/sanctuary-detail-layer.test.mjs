import test from 'node:test';import assert from 'node:assert/strict';
import {aquaticBatchPlan} from '../3d-lab/aquatic-vegetation-adapter.mjs';
import {buildSanctuaryDetailLayer} from '../3d-lab/sanctuary-detail-layer.mjs';
test('floating plants share leaf and flower stages without duplicating submerged plants',()=>{
 const a={kind:'lotus',stage:'bud'},b={kind:'lotus',stage:'open'},c={kind:'vallisneria',stage:null},plan=aquaticBatchPlan([a,b,c]);
 assert.equal(plan.length,4);assert.equal(plan.find(p=>p.key==='lotus').sites.length,2);assert.equal(plan.find(p=>p.key==='vallisneria').sites.length,1);
});
function setup(fail=false){
 const calls=[],parent={add(){calls.push('attach')},remove(){calls.push('detach')}};
 class Group{constructor(){this.position={set(){}};}}
 const part=name=>({group:new Group(),pair:[],missing:[],updateWind(){calls.push(name+' wind')},update(){calls.push(name+' update')},dispose(){calls.push(name+' dispose')}});
 const builders=Object.fromEntries(['sakura','willow','petals','cliffs','rockBeds','bank','aquatic','impact'].map(name=>[name,()=>{calls.push(name+' build');if(fail&&name==='aquatic')throw Error('test failure');return part(name);}]));
 return {calls,parent,T:{Group},options:{builders,materials:Object.fromEntries(['rock','cherryBark','blossom','willowBark','willowLeaf','aquatic'].map(k=>[k,{}])),bankAssets:{},willowAnchor:{x:112,z:26}}};
}
test('one layer orchestrates seven components and one update loop without replacing rock bed by default',()=>{
 const s=setup(),layer=buildSanctuaryDetailLayer(s.T,s.parent,s.options);
 assert.equal(layer.parts.length,7);assert.ok(!s.calls.includes('rockBeds build'));layer.update(1,.033);
 assert.ok(s.calls.includes('sakura wind')&&s.calls.includes('willow wind')&&s.calls.includes('petals update')&&s.calls.includes('impact update'));
 layer.dispose();layer.dispose();assert.equal(s.calls.filter(x=>x==='impact dispose').length,1);
});
test('partial construction failure disposes previous components before attaching layer',()=>{
 const s=setup(true);assert.throws(()=>buildSanctuaryDetailLayer(s.T,s.parent,s.options),/test failure/);
 assert.ok(!s.calls.includes('attach'));assert.ok(s.calls.includes('sakura dispose')&&s.calls.includes('bank dispose'));
});
