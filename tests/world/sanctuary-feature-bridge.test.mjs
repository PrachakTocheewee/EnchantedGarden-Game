import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryFeatureBuilders} from '../../src/world/sanctuary-feature-bridge.mjs';

function fixture(){
  const calls=[],makeGroup=()=>({children:[],add(o){this.children.push(o);},position:{set(...v){calls.push(['position',...v]);}}});
  class Group{constructor(){Object.assign(this,makeGroup());}}
  const make=(name,extra={})=>({...extra,group:{position:{set(...v){calls.push(['position',...v]);}}},updateWind(...a){calls.push([name,'wind',...a]);},dispose(){calls.push([name,'dispose']);}});
  const features={
    sakura:{buildSignatureSakura(T,mount,opts){calls.push(['sakura',mount,opts]);const h=make('sakura',{pair:[{id:1},{id:2}]});mount.add(h.group);return h;}},
    willow:{buildWillow(T,mount,opts){calls.push(['willow',mount,opts]);const h=make('willow');mount.add(h.group);return h;}},
    petals:{buildSakuraPetals(T,mount,pair,opts){calls.push(['petals',pair.length,mount,opts]);const h={mesh:{},update(dt,s){calls.push(['petal-update',dt,s]);},dispose(){calls.push(['petals','dispose']);}};mount.add(h.mesh);return h;}},
    cliffs:{buildWaterfallCliffs(T,mount,material,opts){calls.push(['cliffs',mount,material,opts]);const h={mesh:{},dispose(){calls.push(['cliffs','dispose']);}};mount.add(h.mesh);return h;}},
    bank:{buildBankInstances(T,mount,opts){calls.push(['bank',mount,opts]);return {group:{id:'bank-root'},missing:[],dispose(){calls.push(['bank','dispose']);}};}}
  };
  const kinds=['rock','moss','fern','sedge','root','gravel'],assets={},manifest={},shoreMaterials={};
  for(const kind of kinds){assets[kind]=[{geometry:{id:kind},material:{id:'fallback-'+kind}}];manifest[kind]=[{source:'https://assets.example/'+kind+'.glb',license:'CC0-1.0',version:'1.0.0'}];shoreMaterials[kind]={id:'shore-pbr-'+kind};}
  return {calls,three:{Group},parent:{},features,materials:{bark:{},leaf:{},blossom:{},rock:{}},layout:{sakura:[{},{}]},assets,manifest,shoreMaterials};
}
test('adapts the real feature signatures and routes shared shore PBR materials',()=>{
 const f=fixture(),b=createSanctuaryFeatureBuilders({three:f.three,parent:f.parent,features:f.features,materials:f.materials,layout:f.layout,bankAssets:f.assets,bankAssetManifest:f.manifest,shoreMaterials:f.shoreMaterials});
 const ctx={layout:f.layout,quality:'Medium',paths:[{points:[{x:0,y:0,z:0},{x:0,y:0,z:10}],width:4}],placements:{sakura:[{position:{x:1,y:2,z:3},rootRadius:2},{position:{x:-1,y:2,z:3},rootRadius:2}],willow:[{position:{x:4,y:5,z:6},rootRadius:3,seed:12}]},environment:{wind:{strength:.7}},clock:{elapsed:2}};
 const s1=b.sakura(ctx.placements.sakura[0],ctx),s2=b.sakura(ctx.placements.sakura[1],ctx),w=b.willow(ctx.placements.willow[0],ctx);
 assert.equal(f.calls.filter(x=>x[0]==='sakura').length,1,'signature sakura module owns the approved pair');
 assert.equal(s1.group.children.length,1);assert.equal(s2.group.children.length,0);
 s1.update(1/60,ctx.environment,ctx.clock);w.update(1/60,ctx.environment,ctx.clock);
 const p=b.petals({},ctx);p.update(1/60,ctx.environment);const c=b.cliffs({},ctx),bank=b.bank({cliffHandle:c},ctx);
 assert.equal(p.group.children.length,1,'detached petal mesh is mounted');
 assert.equal(c.group.children.length,1,'detached cliff mesh is mounted');
 assert.equal(bank.group.children.length,1,'detached bank dressing group is mounted');
 assert.ok(f.calls.some(x=>x[0]==='petals'&&x[1]===2));
 assert.ok(f.calls.some(x=>x[0]==='position'&&x[1]===4));
 assert.equal(w.group.children.length,1,'detached willow feature root is mounted into its adapter group');
 assert.ok(f.calls.some(x=>x[0]==='cliffs'&&x[2]===f.materials.rock));
 const bankCall=f.calls.find(x=>x[0]==='bank')[2];
 assert.equal(bankCall.assets.rock[0].material,f.shoreMaterials.rock);
 assert.equal(bankCall.assets.rock[0].geometry,f.assets.rock[0].geometry,'source geometry remains shared and unmodified');
 assert.equal(bankCall.assets.rock[0].provenance.license,'CC0-1.0');
 assert.equal(bankCall.assets.rock[0].provenance.version,'1.0.0');
 assert.deepEqual(bankCall.treeAnchors,[{x:1,z:3,radius:2},{x:-1,z:3,radius:2},{x:4,z:6,radius:3}], 'bank dressing receives real tree-root exclusion anchors');
 assert.deepEqual(bankCall.paths,ctx.paths, 'path clearance contract is forwarded unchanged to bank placement');
 assert.equal(bankCall.cliffHandle,c,'bank placement receives the exact live waterfall-cliff handle for exclusion');
 s1.dispose();s2.dispose();w.dispose();p.dispose();
});
test('fails closed when bank dressing has no cliff exclusion handle',()=>{
 const f=fixture(),b=createSanctuaryFeatureBuilders({three:f.three,parent:f.parent,features:f.features,materials:f.materials,layout:f.layout,bankAssets:f.assets,bankAssetManifest:f.manifest,shoreMaterials:f.shoreMaterials});
 assert.throws(()=>b.bank({}, {layout:f.layout,quality:'Medium',placements:{sakura:[],willow:[]},paths:[],protectedPlacements:[]}),/waterfall cliff handle/);
});
test('fails closed when bank asset provenance, version or shared shore PBR is missing',()=>{
 const f=fixture();delete f.manifest.fern;
 assert.throws(()=>createSanctuaryFeatureBuilders({three:f.three,parent:f.parent,features:f.features,materials:f.materials,layout:f.layout,bankAssets:f.assets,bankAssetManifest:f.manifest,shoreMaterials:f.shoreMaterials}),/provenance/);
 const g=fixture();delete g.manifest.moss[0].version;
 assert.throws(()=>createSanctuaryFeatureBuilders({three:g.three,parent:g.parent,features:g.features,materials:g.materials,layout:g.layout,bankAssets:g.assets,bankAssetManifest:g.manifest,shoreMaterials:g.shoreMaterials}),/source\/license\/version/);
 const h=fixture();delete h.shoreMaterials.gravel;
 assert.throws(()=>createSanctuaryFeatureBuilders({three:h.three,parent:h.parent,features:h.features,materials:h.materials,layout:h.layout,bankAssets:h.assets,bankAssetManifest:h.manifest,shoreMaterials:h.shoreMaterials}),/shore PBR material/);
});
