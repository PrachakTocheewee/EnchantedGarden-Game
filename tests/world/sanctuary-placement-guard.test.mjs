import test from 'node:test';
import assert from 'node:assert/strict';
import {checkSanctuaryRootClearance,createSanctuaryPlacementGuard} from '../../src/world/sanctuary-placement-guard.mjs';

const layout={
  routes:[
    {id:'headwater-a',width:12,points:[{x:-40,y:20,z:0},{x:0,y:30,z:0}]},
    {id:'waterfall',width:48,points:[{x:0,y:30,z:10},{x:0,y:0,z:40}]},
    {id:'outlet',width:12,points:[{x:110,y:0,z:40},{x:180,y:-2,z:100}]}
  ],
  gate:{x:0,z:20,width:52,height:35}
};

test('allows a tree root outside every water, path and gate keep-out',()=>{
  const result=checkSanctuaryRootClearance({x:65,y:3,z:-35},2,{layout,paths:[
    {id:'pond-walk',width:4,points:[{x:80,y:0,z:-40},{x:80,y:0,z:20}]}
  ]});
  assert.equal(result.clear,true);
  assert.deepEqual(result.blockers,[]);
});

test('blocks roots intersecting any tributary, waterfall or downstream outlet',()=>{
  for(const [x,z,id] of [[-20,0,'headwater-a'],[0,24,'waterfall'],[145,70,'outlet']]){
    const result=checkSanctuaryRootClearance({x,y:0,z},2,{layout});
    assert.equal(result.clear,false,id);
    assert.ok(result.blockers.some(b=>b.type==='water'&&b.id===id),id);
  }
});

test('blocks roots inside the Dragon Gate footprint and path corridor',()=>{
  const gate=checkSanctuaryRootClearance({x:0,y:0,z:20},1,{layout});
  assert.ok(gate.blockers.some(b=>b.type==='dragon-gate'));
  const path=checkSanctuaryRootClearance({x:35,y:0,z:0},1,{layout,paths:[
    {id:'bridge-approach',width:5,points:[{x:35,y:0,z:-20},{x:35,y:0,z:20}]}
  ]});
  assert.ok(path.blockers.some(b=>b.type==='path'&&b.id==='bridge-approach'));
});

test('placement callback is compatible with sanctuary staging and rejects invalid inputs',()=>{
  const guard=createSanctuaryPlacementGuard({layout});
  assert.equal(guard({x:65,y:0,z:-35},2),true);
  assert.equal(guard({x:0,y:0,z:24},2),false);
  assert.throws(()=>guard({x:0,y:NaN,z:0},2),/finite/);
  assert.throws(()=>guard({x:0,y:0,z:0},-1),/non-negative/);
});
