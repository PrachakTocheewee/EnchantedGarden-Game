import test from 'node:test';
import assert from 'node:assert/strict';
import {lightingClock,skyAt,bangkokHour} from '../3d-lab/lighting-lab/clock.mjs';

const midnight=Date.parse('2026-03-20T00:00:00+07:00');
test('Bangkok midnight, east dawn, overhead noon and west dusk',()=>{
  assert.equal(bangkokHour(midnight),0);
  const at=h=>skyAt(midnight+h*3600000).sun;
  assert.ok(at(0)[1]<-.9 && at(6)[0]>.95 && at(12)[1]>.9 && at(18)[0]<-.95);
});
test('smooth lighting and unit sky directions over four seasons',()=>{
  const clock=lightingClock();
  for(const offset of [0,92,184,275]){
    let last;
    for(let i=0;i<=1440;i++){
      const p=clock.sample(midnight+offset*86400000+i*60000,i);
      for(const v of [p.sun,p.moon]) assert.ok(Math.abs(Math.hypot(...v)-1)<1e-9);
      assert.ok(p.ambient>=.27 && p.day>=0 && p.day<=1);
      if(last) for(const k of ['day','gold','ambient','direct','lunar'])
        assert.ok(Math.abs(p[k]-last[k])<.05,k);
      last=p;
    }
  }
});
test('overlapping events, cancellation, expiry and live clock restoration',()=>{
  const c=lightingClock(), base=lightingClock(), noon=midnight+43200000;
  const stop=c.trigger('Eclipse',0,6000);
  c.trigger('Solar',0,8000);
  c.trigger('Lunar',0,9000);
  assert.deepEqual(c.sample(noon,0),base.sample(noon,0));
  assert.ok(c.sample(noon,2000).day<.1);
  stop(2000);
  assert.equal(c.sample(noon,2750).weights.Eclipse,.5);
  assert.deepEqual(c.sample(noon,3500).weights,{Solar:1,Lunar:1,Eclipse:0});
  assert.deepEqual(c.sample(midnight,9000),base.sample(midnight,9000));
  assert.throws(()=>c.trigger('Storm',0),RangeError);
});
