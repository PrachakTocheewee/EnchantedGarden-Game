import test from 'node:test';
import assert from 'node:assert/strict';
import {checkSanctuaryRootClearance} from '../../src/world/sanctuary-placement-guard.mjs';

const layout={
  routes:[{id:'tributary',width:8,points:[{x:0,y:4,z:0},{x:0,y:3,z:20}]}],
  gate:{x:30,z:0,width:12}
};

test('rejects malformed water route coordinates instead of silently allowing a root',()=>{
  const malformed={routes:[{id:'broken',width:4,points:[{x:0,y:0,z:0},{x:NaN,y:0,z:10}]}],gate:layout.gate};
  assert.throws(()=>checkSanctuaryRootClearance({x:20,y:0,z:20},1,{layout:malformed}),/finite x\/y\/z/);
});

test('rejects malformed declared path coordinates before evaluating clearance',()=>{
  const paths=[{id:'broken-path',width:3,points:[{x:0,y:0,z:0},{x:0,y:Infinity,z:10}]}];
  assert.throws(()=>checkSanctuaryRootClearance({x:20,y:0,z:20},1,{layout,paths}),/finite x\/y\/z/);
});

test('rejects an invalid Dragon Gate anchor rather than treating it as clear space',()=>{
  const malformed={...layout,gate:{x:NaN,z:0,width:12}};
  assert.throws(()=>checkSanctuaryRootClearance({x:20,y:0,z:20},1,{layout:malformed}),/Dragon Gate clearance anchor/);
});

test('reports water and Dragon Gate as separate root blockers',()=>{
  const water=checkSanctuaryRootClearance({x:0,y:0,z:8},2,{layout});
  assert.equal(water.clear,false);
  assert.ok(water.blockers.some(b=>b.type==='water'));
  const gate=checkSanctuaryRootClearance({x:30,y:0,z:0},2,{layout});
  assert.equal(gate.clear,false);
  assert.ok(gate.blockers.some(b=>b.type==='dragon-gate'));
});
