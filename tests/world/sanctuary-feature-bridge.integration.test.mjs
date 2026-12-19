import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryFeatureBuilders} from '../../src/world/sanctuary-feature-bridge.mjs';

class Group {
  constructor(){this.children=[];this.position={set:(x,y,z)=>{this.position.value=[x,y,z];}};}
  add(object){this.children.push(object);object.parent=this;}
}
const kinds=['rock','moss','fern','sedge','root','gravel'];
function fixture(overrides={}) {
  const calls=[];
  const handle=(name,extra={})=>({
    group:new Group(),dispose(){calls.push(['dispose',name]);},
    ...extra
  });
  const features={
    sakura:{buildSignatureSakura(T,parent,options){calls.push(['sakura',options]);return handle('sakura',{pair:[{position:[-8,0,0]},{position:[8,0,0]}],updateWind(){calls.push(['wind']);}});}},
    willow:{buildWillow(T,parent,options){calls.push(['willow',options]);return handle('willow',{updateWind(){calls.push(['willow-wind']);}});}},
    petals:{buildSakuraPetals(T,parent,pair,options){calls.push(['petals',pair,options]);return handle('petals',{update(){calls.push(['petal-update']);}});}},
    cliffs:{buildWaterfallCliffs(T,parent,rock,options){calls.push(['cliffs',rock,options]);return handle('cliffs',{sites:[{x:0,z:0,base:0,width:2,depth:3,seed:7}]});}},
    bank:{buildBankInstances(T,parent,options){calls.push(['bank',options]);return handle('bank',{missing:[]});}}
  };
  const assets=Object.fromEntries(kinds.map(k=>[k,[{geometry:{kind:k}}]]));
  const manifest=Object.fromEntries(kinds.map(k=>[k,[{source:'polyhaven:'+k,license:'CC0-1.0',version:'1'}]]));
  return {
    calls,features,
    options:{
      three:{Group},parent:new Group(),features,
      materials:{bark:{id:'bark'},leaf:{id:'leaf'},blossom:{id:'blossom'},rock:{id:'rock'}},
      layout:{sakura:[{x:-8,z:0},{x:8,z:0}]},
      bankAssets:assets,bankAssetManifest:manifest,
      shoreMaterials:Object.fromEntries(kinds.map(k=>[k,{id:k+'-shore'}])),
      ...overrides
    }
  };
}
const context={
  layout:{sakura:[{x:-8,z:0},{x:8,z:0}]},
  placements:{sakura:[{position:{x:-8,y:0,z:0},rootRadius:2},{position:{x:8,y:0,z:0},rootRadius:2}],willow:[]},
  quality:'High',paths:[],protectedPlacements:[]
};

test('bridges the existing sakura, willow, petal, cliff and bank entry points in dependency order',()=>{
  const f=fixture(),builders=createSanctuaryFeatureBuilders(f.options);
  const sakura=builders.sakura(context.placements.sakura[0],context);
  builders.sakura(context.placements.sakura[1],context);
  const willow=builders.willow({position:{x:20,y:0,z:10},seed:4},{...context,placements:{...context.placements,willow:[]}});
  const petals=builders.petals({},context);
  const cliffs=builders.cliffs({},context);
  const bank=builders.bank({cliffHandle:cliffs},context);
  assert.equal(f.calls.filter(x=>x[0]==='sakura').length,1);
  assert.equal(f.calls.find(x=>x[0]==='petals')[1].length,2);
  assert.equal(f.calls.find(x=>x[0]==='cliffs')[1],f.options.materials.rock);
  const bankCall=f.calls.find(x=>x[0]==='bank')[1];
  assert.equal(bankCall.cliffHandle,cliffs);
  assert.equal(bankCall.assets.rock[0].provenance.license,'CC0-1.0');
  assert.equal(bankCall.assets.fern[0].material.id,'fern-shore');
  assert.equal(bankCall.paths.length,2,'cliff footprint keep-out corridors are forwarded to bank dressing');
  sakura.update(1,{wind:{strength:.4},}, {elapsed:1});
  willow.update(1,{wind:{strength:.4}}, {elapsed:1});
  petals.update(1,{wind:{strength:.4}});
  for(const item of [sakura,willow,petals,cliffs,bank])item.dispose();
  assert.ok(f.calls.some(x=>x[0]==='wind'));
  assert.ok(f.calls.some(x=>x[0]==='willow-wind'));
  assert.ok(f.calls.some(x=>x[0]==='petal-update'));
});

test('rejects unapproved bank licenses before exposing any renderer builders',()=>{
  const f=fixture();
  f.options.bankAssetManifest.rock[0].license='Unknown-License';
  assert.throws(()=>createSanctuaryFeatureBuilders(f.options),/license is not approved/);
});

test('requires attribution for non-CC0 bank assets',()=>{
  const f=fixture();
  f.options.bankAssetManifest.moss[0].license='CC-BY-4.0';
  assert.throws(()=>createSanctuaryFeatureBuilders(f.options),/attribution is required/);
});
