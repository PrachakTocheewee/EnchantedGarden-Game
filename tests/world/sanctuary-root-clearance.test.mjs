import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryGardenStaging} from '../../src/world/sanctuary-garden-staging.mjs';

test('validates every real tree root footprint before mounting any sanctuary feature',()=>{
  const checks=[],events=[];
  const scene={add:o=>events.push(['add',o]),remove:o=>events.push(['remove',o])};
  const builders={};
  for(const name of ['sakura','willow','petals','cliffs','bank'])
    builders[name]=()=>({object:{name},dispose(){events.push(['dispose',name]);}});
  const placements={
    sakura:[
      {position:{x:12,y:3,z:24},rootRadius:2.4},
      {position:{x:-12,y:3,z:24},rootRadius:2.8}
    ],
    willow:[{position:{x:31,y:2,z:-8},rootRadius:3.6}]
  };
  const stage=createSanctuaryGardenStaging({
    scene,builders,placements,materials:{},layout:{id:'approved-valley'},
    isPlacementClear:(point,radius)=>{
      checks.push({point:{...point},radius});
      return true;
    }
  });
  assert.deepEqual(checks,[
    {point:{x:12,y:3,z:24},radius:2.4},
    {point:{x:-12,y:3,z:24},radius:2.8},
    {point:{x:31,y:2,z:-8},radius:3.6}
  ]);
  assert.equal(events.filter(e=>e[0]==='add').length,5);
  stage.dispose();
});

test('rejects a later tree root conflict atomically before mounting petals, cliffs or bank',()=>{
  const events=[],checks=[];
  const scene={add:o=>events.push(['add',o]),remove:o=>events.push(['remove',o])};
  const builders={};
  for(const name of ['sakura','willow','petals','cliffs','bank'])
    builders[name]=()=>({object:{name},dispose(){}});
  assert.throws(()=>createSanctuaryGardenStaging({
    scene,builders,materials:{},layout:{id:'approved-valley'},
    placements:{
      sakura:[{position:{x:1,y:0,z:2},rootRadius:2}],
      willow:[{position:{x:4,y:0,z:5},rootRadius:3}]
    },
    isPlacementClear:(point,radius)=>{checks.push([point.x,point.z,radius]);return checks.length===1;}
  }),/protected path, water channel or Dragon Gate/);
  assert.equal(checks.length,2);
  assert.equal(events.length,0);
});
