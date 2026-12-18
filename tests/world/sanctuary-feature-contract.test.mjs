import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryFeatureBuilders} from '../../src/world/sanctuary-feature-bridge.mjs';

const methodByFeature={
  sakura:'buildSignatureSakura',
  willow:'buildWillow',
  petals:'buildSakuraPetals',
  cliffs:'buildWaterfallCliffs',
  bank:'buildBankInstances'
};
function fixture(overrides={}) {
  const features={};
  for(const [name,method] of Object.entries(methodByFeature))
    features[name]={[method](){return {dispose(){}};}};
  return {...features,...overrides};
}
const options={
  three:{Group:class{add(){}}},
  parent:{},
  features:fixture(),
  materials:{bark:{},leaf:{},blossom:{},rock:{}},
  layout:{},
  bankAssets:Object.fromEntries(['rock','moss','fern','sedge','root','gravel'].map(k=>[k,[{geometry:{}}]])),
  bankAssetManifest:Object.fromEntries(['rock','moss','fern','sedge','root','gravel'].map(k=>[k,[{source:'https://example.invalid/'+k,license:'CC0-1.0',version:'fixture'}]])),
  shoreMaterials:Object.fromEntries(['rock','moss','fern','sedge','root','gravel'].map(k=>[k,{}]))
};

test('staging adapter validates the actual five renderer entry points eagerly',()=>{
  assert.doesNotThrow(()=>createSanctuaryFeatureBuilders(options));
  for(const [name,method] of Object.entries(methodByFeature)){
    const features=fixture();
    features[name]={};
    assert.throws(
      ()=>createSanctuaryFeatureBuilders({...options,features}),
      new RegExp(name+' feature module must expose '+method)
    );
  }
});

test('missing feature modules fail with a named integration error',()=>{
  for(const name of Object.keys(methodByFeature)){
    const features=fixture();
    delete features[name];
    assert.throws(()=>createSanctuaryFeatureBuilders({...options,features}),new RegExp('missing '+name+' feature module'));
  }
});
