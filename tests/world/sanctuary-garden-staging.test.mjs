import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryGardenStaging} from '../../src/world/sanctuary-garden-staging.mjs';

function fixture(overrides={}) {
  const events=[];
  const scene={add:o=>events.push(['add',o]),remove:o=>events.push(['remove',o])};
  const builders={};
  for(const name of ['sakura','willow','petals','cliffs','bank'])
    builders[name]=(...args)=>({object:{name,args},update(dt,env,clock){events.push(['update',name,env,clock.frame]);},dispose(){events.push(['dispose',name]);}});
  return {events,scene,builders,placements:{sakura:[{position:{x:2,y:0,z:3},rootRadius:2}],willow:[{position:{x:-4,y:0,z:1},rootRadius:3}]},materials:{},layout:{id:'approved-layout'},isPlacementClear:()=>true,...overrides};
}

test('mounts existing tree, petal, cliff and bank builders without owning their geometry',()=>{
  const f=fixture(),stage=createSanctuaryGardenStaging(f);
  assert.deepEqual(stage.diagnostics,{treeCount:2,petals:true,cliffs:true,bank:true,quality:'High',sharedEnvironment:true});
  assert.equal(f.events.filter(e=>e[0]==='add').length,5);
  stage.update(1/60,{wind:{x:0.5,z:0.5,strength:0.7},dayPhase:0.4});
  const frames=f.events.filter(e=>e[0]==='update');
  assert.equal(frames.length,5);
  assert.ok(frames.every(e=>e[2].wind.strength===0.7 && e[2].dayPhase===0.4 && e[3]===1));
  stage.dispose();
  assert.equal(f.events.filter(e=>e[0]==='remove').length,5);
  assert.equal(f.events.filter(e=>e[0]==='dispose').length,5);
});

test('rejects sakura/willow roots that intrude into protected route, water or gate zones',()=>{
  const f=fixture({isPlacementClear:()=>false});
  assert.throws(()=>createSanctuaryGardenStaging(f),/protected path, water channel or Dragon Gate/);
  assert.equal(f.events.length,0);
});

test('rolls back already-mounted objects when a downstream builder fails',()=>{
  const f=fixture();
  f.builders.petals=()=>{throw new Error('petal anchor missing');};
  assert.throws(()=>createSanctuaryGardenStaging(f),/petal anchor missing/);
  assert.equal(f.events.filter(e=>e[0]==='add').length,2);
  assert.equal(f.events.filter(e=>e[0]==='remove').length,2);
  assert.equal(f.events.filter(e=>e[0]==='dispose').length,2);
});

test('requires all existing feature builders and valid frame deltas',()=>{
  const f=fixture();delete f.builders.cliffs;
  assert.throws(()=>createSanctuaryGardenStaging(f),/missing existing cliffs builder/);
  const stage=createSanctuaryGardenStaging(fixture());
  assert.throws(()=>stage.update(-1),/invalid frame delta/);
  assert.throws(()=>stage.update(1,{wind:{x:NaN,z:0,strength:1}}),/invalid shared environment frame/);
});
