import {createPrewarmQueue} from '../../src/rendering/p0-prewarm-queue.mjs';
import {test} from 'node:test';
function check(x){if(!x)throw Error('assertion failed')}
test('duplicate', function duplicate(){const q=createPrewarmQueue({now:()=>0});let n=0;check(q.enqueue('a',()=>{n++;return true}));check(!q.enqueue('a',()=>true));check(q.tick({morph:true})===0);check(q.tick()===1&&n===1);});
test('fairness', function fairness(){const q=createPrewarmQueue({now:()=>0,maxSteps:2});const a=[];q.enqueue('a',()=>{a.push('a');return false});q.enqueue('b',()=>{a.push('b');return true});check(q.tick()===2&&a.join()==='a,b'&&q.pending===1);});
test('budget', function budget(){let t=0;const q=createPrewarmQueue({now:()=>t});q.enqueue('a',()=>{t+=3;return false});check(q.tick({frameMs:30})===0);check(q.tick()===1&&q.pending===1);});
test('recovery', function recovery(){const q=createPrewarmQueue({now:()=>0});q.enqueue('bad',()=>{throw Error('bad')});let caught=false;try{q.tick()}catch(e){caught=true}check(caught);q.enqueue('good',()=>true);check(q.tick()===1);});