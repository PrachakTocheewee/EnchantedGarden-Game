import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryGardenStaging} from '../../src/world/sanctuary-garden-staging.mjs';
import {createSanctuaryFeatureBuilders} from '../../src/world/sanctuary-feature-bridge.mjs';

test('P0 sanctuary staging wires shared wind, petal anchors, cliff exclusion and bank contracts',()=>{
  const events=[];
  const scene={add:o=>events.push(['add',o]),remove:o=>events.push(['remove',o])};
  const builders={};
  for(const name of ['sakura','willow','petals','cliffs','bank'])
    builders[name]=(...args)=>({object:{name,args},update(){events.push(['update',name]);},dispose(){events.push(['dispose',name]);}});
  const paths=[{id:'stream-bank-path',width:4,points:[{x:0,y:0,z:0},{x:0,y:0,z:10}]}];
  const stage=createSanctuaryGardenStaging({
    scene,builders,placements:{
      sakura:[{position:{x:1,y:0,z:2},rootRadius:2},{position:{x:-1,y:0,z:2},rootRadius:2}],
      willow:[{position:{x:4,y:0,z:5},rootRadius:3}]
    },materials:{},layout:{id:'approved-layout'},paths,isPlacementClear:()=>true,
    wind:{x:1,z:0,strength:.6}
  });
  assert.equal(events.filter(e=>e[0]==='add').length,5);
  stage.update(1/60,{wind:{x:.2,z:.8,strength:.9},dayPhase:.5});
  assert.equal(events.filter(e=>e[0]==='update').length,5);
  stage.dispose();
  assert.equal(events.filter(e=>e[0]==='remove').length,5);
  assert.equal(events.filter(e=>e[0]==='dispose').length,5);
});

test('P0 feature adapter forwards shared PBR, licensed asset provenance, tree-root and path exclusions',()=>{
  const kinds=['rock','moss','fern','sedge','root','gravel'],assets={},manifest={},shoreMaterials={};
  for(const kind of kinds){
    assets[kind]=[{geometry:{kind}}];
    // Synthetic fixture metadata only; real asset acquisition still requires separate license review.
    manifest[kind]=[{source:'fixture:'+kind,license:'CC0-1.0',version:'fixture-1'}];
    shoreMaterials[kind]={kind};
  }
  const calls=[];
  const three={Group:class{constructor(){this.children=[];}add(o){this.children.push(o);}}};
  const make=(extra={})=>({group:{position:{set(){}}},updateWind(){},update(){},dispose(){},...extra});
  const features={
    sakura:{buildSignatureSakura(T,mount){const h=make({pair:[{position:[1,0,2]},{position:[-1,0,2]}]});mount.add(h.group);return h;}},
    willow:{buildWillow(T,mount){const h=make();mount.add(h.group);return h;}},
    petals:{buildSakuraPetals(T,mount,pair){assert.equal(pair.length,2);const h={mesh:{},update(){},dispose(){}};mount.add(h.mesh);return h;}},
    cliffs:{buildWaterfallCliffs(T,mount){const h={mesh:{},sites:[{seed:314,x:12,z:-8,base:4,width:5,depth:3}],dispose(){}};mount.add(h.mesh);return h;}},
    bank:{buildBankInstances(T,mount,options){calls.push(options);return {group:{},missing:[],dispose(){}};}}
  };
  const bridge=createSanctuaryFeatureBuilders({
    three,parent:{},features,materials:{bark:{},leaf:{},blossom:{},rock:{}},layout:{},
    bankAssets:assets,bankAssetManifest:manifest,shoreMaterials
  });
  const paths=[{id:'bank-path',width:3,points:[{x:0,y:0,z:0},{x:0,y:0,z:12}]}];
  const context={
    layout:{sakura:[{x:1,z:2},{x:-1,z:2}]},quality:'High',paths,
    placements:{
      sakura:[{position:{x:1,y:0,z:2},rootRadius:2},{position:{x:-1,y:0,z:2},rootRadius:2}],
      willow:[{position:{x:4,y:0,z:5},rootRadius:3}]
    },protectedPlacements:[]
  };
  assert.throws(()=>bridge.sakura(context.placements.sakura[0],{...context,layout:{sakura:[{x:100,z:100},{x:120,z:100}]}}),/does not match guarded layout anchor/);
  const s1=bridge.sakura(context.placements.sakura[0],context);
  const s2=bridge.sakura(context.placements.sakura[1],context);
  const willow=bridge.willow(context.placements.willow[0],context);
  s1.update(1/60,{wind:{strength:.7}},{elapsed:1});
  willow.update(1/60,{wind:{strength:.7}},{elapsed:1});
  bridge.petals({},context);
  const cliff=bridge.cliffs({},context);
  bridge.bank({cliffHandle:cliff},context);
  const bank=calls[0];
  assert.equal(bank.cliffHandle,cliff);
  assert.deepEqual(bank.treeAnchors,[
    {x:1,z:2,radius:2},{x:-1,z:2,radius:2},{x:4,z:5,radius:3}
  ]);
  assert.equal(bank.paths[0],paths[0]);
  assert.equal(bank.paths.length,paths.length+cliff.sites.length*2);
  assert.ok(bank.paths.some(path=>path.id==='waterfall-cliff-keepout-'+cliff.sites[0].seed));
  assert.ok(bank.paths.some(path=>path.id==='waterfall-cliff-keepout-cross-'+cliff.sites[0].seed));
  assert.equal(bank.assets.rock[0].material,shoreMaterials.rock);
  assert.equal(bank.assets.rock[0].geometry,assets.rock[0].geometry);
  assert.equal(bank.assets.rock[0].provenance.license,'CC0-1.0');
  assert.equal(bank.assets.rock[0].provenance.version,'fixture-1');
  s1.dispose();s2.dispose();willow.dispose();
});
