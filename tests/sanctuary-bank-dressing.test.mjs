import test from 'node:test';import assert from 'node:assert/strict';
import {sanctuaryBankSites,bankSiteAllowed,shoreBudgets} from '../3d-lab/sanctuary-bank-dressing.mjs';
import {valley,terrainHeight} from '../3d-lab/valley-600-layout.mjs';
import {shoreMaterial} from '../3d-lab/shore-material-blend.mjs';
test('all sites avoid channels and clearance, match ground and wetness',()=>{const a=sanctuaryBankSites();assert.ok(a.length>100);for(const s of a){assert.ok(bankSiteAllowed(s.x,s.z,{treeAnchors:valley.sakura}));assert.ok(Math.abs(s.y-terrainHeight(s.x,s.z))<1e-9);assert.ok(Math.abs(s.wetness-shoreMaterial(s.x,s.z).wetness)<1e-9);assert.ok(s.size>0);}});
test('seeded distribution is repeatable and has multiple species',()=>{const a=sanctuaryBankSites(),b=sanctuaryBankSites();assert.equal(JSON.stringify(a),JSON.stringify(b));assert.ok(new Set(a.map(s=>s.kind)).size>=5);});
test('quality budgets constrain density',()=>{for(const quality of ['Low','Medium','High']){const a=sanctuaryBankSites({quality});assert.ok(a.length<=112*shoreBudgets[quality]);assert.ok(a.length>0);}});
test('explicit paths are kept clear',()=>{const paths=[{width:8,points:[{x:110,z:0},{x:110,z:60}]}];const a=sanctuaryBankSites({paths});assert.ok(a.every(s=>bankSiteAllowed(s.x,s.z,{paths})));assert.ok(!bankSiteAllowed(110,26,{paths}));});
