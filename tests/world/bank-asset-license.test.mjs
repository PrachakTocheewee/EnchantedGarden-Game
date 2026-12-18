import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryFeatureBuilders} from '../../src/world/sanctuary-feature-bridge.mjs';

function fixture(license, attribution) {
  const kinds=['rock','moss','fern','sedge','root','gravel'];
  const bankAssets={},bankAssetManifest={},shoreMaterials={};
  for(const kind of kinds) {
    bankAssets[kind]=[{geometry:{kind}}];
    bankAssetManifest[kind]=[{source:'https://assets.example/'+kind,license,version:'1.0.0',...(attribution?{attribution}:{})}];
    shoreMaterials[kind]={kind};
  }
  const feature=()=>({build(){return {dispose(){}};}});
  return ()=>createSanctuaryFeatureBuilders({
    three:{Group:class{add(){}}},parent:{},features:{
      sakura:feature(),willow:feature(),petals:feature(),cliffs:feature(),bank:feature()
    },materials:{bark:{},leaf:{},blossom:{},rock:{}},layout:{},
    bankAssets,bankAssetManifest,shoreMaterials
  });
}

test('bank dressing accepts CC0 without attribution',()=>{
  assert.doesNotThrow(fixture('CC0-1.0'));
});

test('bank dressing accepts CC BY only when attribution is present',()=>{
  assert.doesNotThrow(fixture('CC-BY-4.0','Poly Haven asset author'));
  assert.throws(fixture('CC-BY-4.0'),/attribution is required/);
});

test('bank dressing rejects unverified or non-redistributable licenses',()=>{
  assert.throws(fixture('unknown'),/license is not approved for redistribution/);
  assert.throws(fixture('CC-BY-SA-4.0','author'),/license is not approved for redistribution/);
});
