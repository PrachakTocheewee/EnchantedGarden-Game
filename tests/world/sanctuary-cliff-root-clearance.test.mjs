import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryGardenStaging} from '../../src/world/sanctuary-garden-staging.mjs';

test('waterfall cliff footprints are guarded before sakura or willow allocation',()=>{
  const events=[];
  const scene={
    add(object){events.push(['add',object.name]);},
    remove(object){events.push(['remove',object.name]);}
  };
  const builders={
    cliffs(){events.push(['build','cliffs']);return {
      object:{name:'cliff-root'},
      sites:[{seed:9,x:0,z:0,base:0,width:4,depth:3}],
      dispose(){events.push(['dispose','cliffs']);}
    };},
    sakura(){events.push(['build','sakura']);return {object:{name:'sakura'},dispose(){events.push(['dispose','sakura']);}};},
    willow(){events.push(['build','willow']);return {object:{name:'willow'},dispose(){events.push(['dispose','willow']);}};},
    petals(){events.push(['build','petals']);return {object:{name:'petals'},dispose(){events.push(['dispose','petals']);}};},
    bank(){events.push(['build','bank']);return {object:{name:'bank'},dispose(){events.push(['dispose','bank']);}};}
  };
  const layout={routes:[],gate:{x:1000,z:1000,width:10}};
  assert.throws(()=>createSanctuaryGardenStaging({
    scene,builders,placements:{
      sakura:[{position:{x:0,y:0,z:0},rootRadius:1}],
      willow:[]
    },materials:{},layout
  }),/protected path, water channel or Dragon Gate/);
  assert.deepEqual(events,[
    ['build','cliffs'],
    ['add','cliff-root'],
    ['remove','cliff-root'],
    ['dispose','cliffs']
  ]);
});

test('tree placement proceeds when the actual cliff footprint is clear',()=>{
  const events=[];
  const scene={add:o=>events.push(['add',o.name]),remove:o=>events.push(['remove',o.name])};
  const builders={
    cliffs(){return {object:{name:'cliffs'},sites:[{seed:1,x:40,z:40,base:0,width:2,depth:2}],dispose(){events.push(['dispose','cliffs']);}};},
    sakura(){return {object:{name:'sakura'},dispose(){events.push(['dispose','sakura']);}};},
    willow(){return {object:{name:'willow'},dispose(){events.push(['dispose','willow']);}};},
    petals(){return {object:{name:'petals'},dispose(){events.push(['dispose','petals']);}};},
    bank(){return {object:{name:'bank'},dispose(){events.push(['dispose','bank']);}};}
  };
  const stage=createSanctuaryGardenStaging({
    scene,builders,placements:{
      sakura:[{position:{x:0,y:0,z:0},rootRadius:1}],
      willow:[]
    },materials:{},layout:{routes:[],gate:{x:1000,z:1000,width:10}}
  });
  assert.equal(stage.diagnostics.treeCount,1);
  assert.deepEqual(events.map(e=>e[1]),['cliffs','sakura','petals','bank']);
  stage.dispose();
  assert.equal(events.filter(e=>e[0]==='remove').length,4);
});
