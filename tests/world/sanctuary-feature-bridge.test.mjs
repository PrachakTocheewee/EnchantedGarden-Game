import test from 'node:test';
import assert from 'node:assert/strict';
import {createSanctuaryFeatureBuilders} from '../../src/world/sanctuary-feature-bridge.mjs';

test('maps existing feature modules to the staging builder contract',()=>{
 const calls=[];
 const group={position:{set(...v){calls.push(['position',...v]);}}};
 const make=(name,extra={})=>({...extra,group,updateWind(...a){calls.push([name,'wind',...a]);},dispose(){calls.push([name,'dispose']);}});
 const features={
  sakura:{buildSignatureSakura(...a){calls.push(['sakura',a[2]]);return make('sakura',{pair:[{architecture:{flowers:[{position:[0,10,0],radius:.1,tint:1}]},position:[0,0,0]}]});}},
  willow:{buildWillow(...a){calls.push(['willow',a[2]]);return make('willow');}},
  petals:{buildSakuraPetals(...a){calls.push(['petals',a[2].length,a[3]]);return {mesh:{},update(dt,s){calls.push(['petal-update',dt,s]);},dispose(){calls.push(['petals','dispose']);}};}},
  cliffs:{buildWaterfallCliffs(...a){calls.push(['cliffs',a[3]]);return {mesh:{},dispose(){calls.push(['cliffs','dispose']);}};}},
  bank:{buildBankInstances(...a){calls.push(['bank',a[2]]);return {missing:[],dispose(){calls.push(['bank','dispose']);}};}}
 };
 const materials={bark:{},leaf:{},blossom:{},rock:{}},layout={id:'layout'};
 const builders=createSanctuaryFeatureBuilders({three:{},parent:{},features,materials,layout,paths:[],bankAssets:{}});
 const ctx={layout,quality:'Medium',placements:{sakura:[{position:{x:1,y:2,z:3},rootRadius:2}],willow:[{position:{x:4,y:5,z:6},rootRadius:3,seed:12}]},environment:{wind:{strength:.7}},clock:{elapsed:2}};
 const s=builders.sakura(ctx.placements.sakura[0],ctx);
 const w=builders.willow(ctx.placements.willow[0],ctx);
 assert.equal(calls.find(x=>x[0]==='position')[1],4);
 s.update(1/60,ctx.environment,ctx.clock);w.update(1/60,ctx.environment,ctx.clock);
 const p=builders.petals({},ctx);p.update(1/60,ctx.environment);
 builders.cliffs({},ctx);builders.bank({},ctx);
 assert.ok(calls.some(x=>x[0]==='petals'&&x[1]===1));
 assert.ok(calls.some(x=>x[0]==='cliffs'));
 assert.ok(calls.some(x=>x[0]==='bank'));
 s.dispose();w.dispose();p.dispose();
});

test('fails closed when a required shared material or feature module is absent',()=>{
 assert.throws(()=>createSanctuaryFeatureBuilders({}),/Three.js namespace/);
 assert.throws(()=>createSanctuaryFeatureBuilders({three:{},parent:{},features:{},materials:{},layout:{}}),/sakura feature module/);
});
