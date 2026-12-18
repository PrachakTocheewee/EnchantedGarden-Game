import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryWorldStaging} from '../../src/world/sanctuary-world-staging.mjs';

function fixture(){
 const events=[];
 const scene={children:[],add(o){this.children.push(o);events.push(['add',o]);},remove(o){this.children=this.children.filter(x=>x!==o);events.push(['remove',o]);}};
 class Group{constructor(){this.children=[];this.position={set(){}};}add(o){this.children.push(o);o.parent=this;}}
 const calls=[];
 const handle=(name,extra={})=>({group:{name,position:{set(){}}},update(){calls.push(['update',name]);},updateWind(){calls.push(['wind',name]);},dispose(){calls.push(['dispose',name]);},...extra});
 const features={
  sakura:{buildSignatureSakura(T,mount){const h=handle('sakura',{pair:[{position:[20,0,20]},{position:[30,0,20]}]});mount.add(h.group);return h;}},
  willow:{buildWillow(T,mount){const h=handle('willow');mount.add(h.group);return h;}},
  petals:{buildSakuraPetals(T,mount,pair){assert.equal(pair.length,2);const h={mesh:{name:'petals'},update(){calls.push(['update','petals']);},dispose(){calls.push(['dispose','petals']);}};mount.add(h.mesh);return h;}},
  cliffs:{buildWaterfallCliffs(T,mount){const h={mesh:{name:'cliffs'},sites:[],dispose(){calls.push(['dispose','cliffs']);}};mount.add(h.mesh);return h;}},
  bank:{buildBankInstances(T,mount){const h={group:{name:'bank'},missing:[],dispose(){calls.push(['dispose','bank']);}};mount.add(h.group);return h;}}
 };
 const kinds=['rock','moss','fern','sedge','root','gravel'],bankAssets={},bankAssetManifest={},shoreMaterials={};
 for(const kind of kinds){bankAssets[kind]=[{geometry:{kind}}];bankAssetManifest[kind]=[{source:'fixture:'+kind,license:'CC0-1.0',version:'test-fixture'}];shoreMaterials[kind]={kind};}
 return {events,scene,calls,three:{Group},features,bankAssets,bankAssetManifest,shoreMaterials};
}
test('composes the existing sakura/willow/petal/cliff/bank modules into one guarded live staging',()=>{
 const f=fixture(),diagnostics=[];
 const stage=createSanctuaryWorldStaging({
  ...f,materials:{bark:{},leaf:{},blossom:{},rock:{}},layout:{routes:[],gate:{x:100,z:100,width:10},sakura:[{x:20,z:20},{x:30,z:20}]},
  placements:{sakura:[{position:{x:20,y:0,z:20},rootRadius:2},{position:{x:30,y:0,z:20},rootRadius:2}],willow:[{position:{x:40,y:0,z:20},rootRadius:3}]},
  paths:[],isPlacementClear:()=>true,wind:{x:1,z:0,strength:.7},onDiagnostic:e=>diagnostics.push(e)
 });
 assert.equal(f.scene.children.length,5);
 stage.update(1/60,{wind:{x:.2,z:.8,strength:.9},dayPhase:.6});
 assert.equal(f.calls.filter(x=>x[0]==='wind').length,2);
 assert.equal(f.calls.filter(x=>x[0]==='update').length,1);
 assert.equal(diagnostics.filter(x=>x.type==='mounted').length,5);
 stage.dispose();
 assert.equal(f.scene.children.length,0);
 assert.equal(f.calls.filter(x=>x[0]==='dispose').length,5);
});
test('fails before mounting when verified bank asset provenance is incomplete',()=>{
 const f=fixture();delete f.bankAssetManifest.rock;
 assert.throws(()=>createSanctuaryWorldStaging({
  ...f,materials:{bark:{},leaf:{},blossom:{},rock:{}},layout:{routes:[],gate:{x:100,z:100,width:10}},
  placements:{sakura:[],willow:[]},isPlacementClear:()=>true
 }),/provenance/);
 assert.equal(f.scene.children.length,0);
});
