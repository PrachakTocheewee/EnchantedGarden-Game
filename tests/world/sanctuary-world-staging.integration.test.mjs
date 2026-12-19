import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryWorldStaging} from '../../src/world/sanctuary-world-staging.mjs';
import {valley} from '../../3d-lab/valley-600-layout.mjs';

function fixture(){
  const events=[];
  class Group{
    constructor(){this.children=[];this.position={set:(...p)=>events.push(['position',...p])};}
    add(object){this.children.push(object);object.parent=this;}
  }
  const three={Group},group=()=>new Group();
  const featureHandle=(name,extra={})=>({
    group:group(),
    updateWind(...args){events.push([name,'wind',...args]);},
    update(...args){events.push([name,'update',...args]);},
    dispose(){events.push([name,'dispose']);},
    ...extra
  });
  const sakuraPair=valley.sakura.map(p=>({position:[p.x,0,p.z]}));
  const features={
    sakura:{buildSignatureSakura(T,mount){const h=featureHandle('sakura',{pair:sakuraPair});mount.add(h.group);return h;}},
    willow:{buildWillow(T,mount){const h=featureHandle('willow');mount.add(h.group);return h;}},
    petals:{buildSakuraPetals(T,mount,pair){assert.equal(pair.length,2);const h=featureHandle('petals',{mesh:{}});mount.add(h.mesh);return h;}},
    cliffs:{buildWaterfallCliffs(T,mount){const h=featureHandle('cliffs',{mesh:{},sites:[]});mount.add(h.mesh);return h;}},
    bank:{buildBankInstances(T,mount,options){events.push(['bank-options',options]);return {group:group(),missing:[],dispose(){events.push(['bank','dispose']);}};}}
  };
  const kinds=['rock','moss','fern','sedge','root','gravel'];
  const bankAssets={},bankAssetManifest={},shoreMaterials={};
  for(const kind of kinds){
    bankAssets[kind]=[{geometry:{kind}}];
    // Synthetic fixture metadata; production assets must carry their own audited source record.
    bankAssetManifest[kind]=[{source:'fixture:'+kind,license:'CC0-1.0',version:'test-fixture'}];
    shoreMaterials[kind]={kind};
  }
  const scene={children:[],add(o){this.children.push(o);events.push(['scene-add',o]);},remove(o){this.children=this.children.filter(x=>x!==o);events.push(['scene-remove',o]);}};
  return {events,scene,three,features,bankAssets,bankAssetManifest,shoreMaterials};
}

test('world composition connects signature sakura, willow, petals, waterfall cliffs and bank dressing in one owned scene stage',()=>{
  const f=fixture();
  const placements={
    sakura:valley.sakura.map(p=>({position:{x:p.x,y:0,z:p.z},rootRadius:2,seed:p.seed})),
    willow:[{position:{x:200,y:0,z:150},rootRadius:2,seed:9}]
  };
  const stage=createSanctuaryWorldStaging({
    three:f.three,scene:f.scene,features:f.features,
    materials:{bark:{},leaf:{},blossom:{},rock:{}},layout:valley,
    placements,bankAssets:f.bankAssets,
    bankAssetManifest:f.bankAssetManifest,shoreMaterials:f.shoreMaterials,
    paths:[],quality:'High',wind:{x:1,z:0,strength:.6},dayPhase:.25
  });
  assert.deepEqual(stage.diagnostics,{
    treeCount:3,petals:true,cliffs:true,bank:true,quality:'High',
    sharedEnvironment:true,automaticPlacementGuard:true
  });
  assert.equal(f.scene.children.length,5);
  const bank=f.events.find(e=>e[0]==='bank-options')[1];
  assert.ok(bank.cliffHandle,'bank placement receives the exact cliff exclusion handle');
  assert.equal(bank.assets.rock[0].material,f.shoreMaterials.rock);
  assert.equal(bank.assets.rock[0].geometry,f.bankAssets.rock[0].geometry);
  assert.equal(bank.assets.rock[0].provenance.license,'CC0-1.0');
  assert.equal(bank.treeAnchors.length,3);

  stage.update(1/60,{wind:{x:.2,z:.8,strength:.9},dayPhase:.5});
  assert.ok(f.events.some(e=>e[0]==='sakura'&&e[1]==='wind'));
  assert.ok(f.events.some(e=>e[0]==='willow'&&e[1]==='wind'));
  assert.ok(f.events.some(e=>e[0]==='petals'&&e[1]==='update'));
  stage.dispose();
  assert.equal(f.scene.children.length,0);
  assert.equal(f.events.filter(e=>e[1]==='dispose').length,5);
});
