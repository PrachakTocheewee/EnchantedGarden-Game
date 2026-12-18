import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryGardenStaging} from '../../src/world/sanctuary-garden-staging.mjs';

function builders(events,contexts=[]){
  const out={};
  for(const name of ['sakura','willow','petals','cliffs','bank'])
    out[name]=(...args)=>{contexts.push(args.at(-1));return {object:{name},dispose(){events.push(['dispose',name]);}};};
  return out;
}
const layout={
  routes:[{id:'water-away',width:4,points:[{x:100,y:0,z:0},{x:100,y:0,z:20}]}],
  gate:{x:120,z:0,width:10}
};
const placements={sakura:[],willow:[{position:{x:2,y:0,z:5},rootRadius:1}]};

test('omitted path width uses the documented 3m default in automatic root clearance',()=>{
  const events=[],scene={add:o=>events.push(['add',o]),remove:o=>events.push(['remove',o])};
  const paths=[{id:'bank-walk',points:[{x:0,y:0,z:0},{x:0,y:0,z:10}]}];
  assert.throws(()=>createSanctuaryGardenStaging({
    scene,builders:builders(events),placements,materials:{},layout,paths
  }),/protected path, water channel or Dragon Gate/);
  assert.equal(events.length,0);
});

test('normalized default width is forwarded to every staging builder',()=>{
  const events=[],contexts=[],scene={add:o=>events.push(['add',o]),remove:o=>events.push(['remove',o])};
  const paths=[{id:'distant-walk',points:[{x:-20,y:0,z:0},{x:-20,y:0,z:10}]}];
  const stage=createSanctuaryGardenStaging({
    scene,builders:builders(events,contexts),placements,materials:{},layout,paths
  });
  assert.equal(stage.diagnostics.automaticPlacementGuard,true);
  assert.equal(contexts.length,5);
  assert.ok(contexts.every(context=>context.paths[0].width===3));
  stage.dispose();
  assert.equal(events.filter(e=>e[0]==='add').length,5);
});
