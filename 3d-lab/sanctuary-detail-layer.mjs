// One composable sanctuary detail layer, to be called by the existing renderer.
// Explicit opt-in: this does not replace V36 or touch the dragon system.
// The caller owns scene lights, water surface, terrain, source materials,
// camera and render loop; all coordinates must be the approved metre layout.
import {valley,terrainHeight} from './valley-600-layout.mjs';
import {buildSignatureSakura} from './sakura-architecture.mjs';
import {buildWillow} from './willow-architecture.mjs';
import {buildSakuraPetals} from './sakura-petal-drift.mjs';
import {buildWaterfallCliffs} from './waterfall-cliff-detail.mjs';
import {buildChannelRockBeds} from './sanctuary-rock-bed.mjs';
import {buildBankInstances} from './sanctuary-bank-dressing.mjs';
import {buildAquaticVegetation} from './aquatic-vegetation-adapter.mjs';
import {buildImpactPoints} from './waterfall-impact-fx.mjs';
export function buildSanctuaryDetailLayer(T,parent,{layout=valley,quality='Medium',materials,bankAssets,willowAnchor,paths=[],includeRockBeds=false,builders={}}={}){
 if(!['Low','Medium','High'].includes(quality))throw new RangeError('invalid quality');
 for(const k of ['rock','cherryBark','blossom','willowBark','willowLeaf','aquatic'])if(!materials?.[k])throw new Error('Missing scene material: '+k);
 if(!bankAssets||!willowAnchor||![willowAnchor.x,willowAnchor.z].every(Number.isFinite))throw new Error('Explicit bank assets and willow location required');
 const b={sakura:buildSignatureSakura,willow:buildWillow,petals:buildSakuraPetals,cliffs:buildWaterfallCliffs,rockBeds:buildChannelRockBeds,bank:buildBankInstances,aquatic:buildAquaticVegetation,impact:buildImpactPoints,...builders};
 const group=new T.Group(),parts=[],own=part=>{parts.push(part);return part;};
 group.name='Sanctuary detail layer (metres)';
 let disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;parent.remove(group);for(let i=parts.length-1;i>=0;i--)parts[i].dispose();};
 try{
 const sakura=own(b.sakura(T,group,{layout,quality,barkMaterial:materials.cherryBark,blossomMaterial:materials.blossom}));
 const willow=own(b.willow(T,group,{quality,barkMaterial:materials.willowBark,leafMaterial:materials.willowLeaf}));
 willow.group.position.set(willowAnchor.x,terrainHeight(willowAnchor.x,willowAnchor.z,layout),willowAnchor.z);
 const petals=own(b.petals(T,group,sakura.pair,{layout,quality,blossomMaterial:materials.blossom}));
 own(b.cliffs(T,group,materials.rock,{layout,quality}));
 if(includeRockBeds)own(b.rockBeds(T,group,materials.rock,{layout,quality}));
 const bank=own(b.bank(T,group,{layout,quality,assets:bankAssets,paths,treeAnchors:[...layout.sakura,willowAnchor]}));
 if(bank.missing.length)throw new Error('Missing bank asset types: '+bank.missing.join(', '));
 own(b.aquatic(T,group,{layout,quality,materials:materials.aquatic}));
 const impact=own(b.impact(T,group,{layout}));
 parent.add(group);
 return {group,parts,update(time,dt,{wind=.5,morph=false,light=1,pixelScale=700}={}){
  if(disposed)return;
  sakura.updateWind(time,wind);willow.updateWind(time,wind);
  petals.update(dt,{wind,morph});impact.update(time,{quality,morph,light,pixelScale,windX:wind});
 },dispose};
 }catch(err){dispose();throw err;}
}
