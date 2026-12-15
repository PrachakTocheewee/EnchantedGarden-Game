// Adapts existing feature modules to sanctuary-garden-staging.
// Feature modules remain injected and retain ownership of their geometry/material internals.
function need(value,label){if(!value)throw new TypeError('missing '+label);}
function root(T){return new T.Group();}
function positionOf(placement){return placement.position ?? placement;}
export function createSanctuaryFeatureBuilders({three,parent,features,materials,layout,quality='High',paths=[],bankAssets={}}={}){
  need(three,'Three.js namespace');need(parent,'scene parent');need(features,'feature module set');need(materials,'shared material set');need(layout,'approved valley layout');
  for(const key of ['sakura','willow','petals','cliffs','bank'])need(features[key],key+' feature module');
  const {sakura,willow,petals,cliffs,bank}=features;
  const bark=need(materials.bark,'shared bark material'),leaf=need(materials.leaf,'shared leaf material');
  const blossom=need(materials.blossom,'shared blossom material'),rock=need(materials.rock,'shared rock material');
  let sakuraHandle=null,sakuraMounted=false;
  return {
    sakura(placement,context){const mount=root(three),ownsPair=!sakuraHandle;if(ownsPair){sakuraHandle=sakura.buildSignatureSakura(three,mount,{layout:context.layout,quality:context.quality,barkMaterial:bark,blossomMaterial:blossom});sakuraMounted=true;}return {group:mount,update(dt,env,clock){if(ownsPair)sakuraHandle?.updateWind(clock.elapsed,env.wind.strength);},dispose(){if(ownsPair&&sakuraMounted){sakuraHandle.dispose();sakuraHandle=null;sakuraMounted=false;}}};},
    willow(placement,context){const mount=root(three),p=positionOf(placement),handle=willow.buildWillow(three,mount,{seed:placement.seed??79,height:placement.height??13,quality:context.quality,barkMaterial:bark,leafMaterial:leaf});handle.group.position.set(p.x,p.y,p.z);mount.add(handle.group);return {group:mount,update(dt,env,clock){handle.updateWind(clock.elapsed,env.wind.strength);},dispose(){handle.dispose();}};},
    petals(options,context){const mount=root(three),pair=sakuraHandle?.pair??[],handle=petals.buildSakuraPetals(three,mount,pair,{layout:context.layout,quality:context.quality,blossomMaterial:blossom});return {group:mount,update(dt,env){handle.update(dt,{wind:env.wind.strength});},dispose(){handle.dispose();}};},
    cliffs(options,context){const mount=root(three),handle=cliffs.buildWaterfallCliffs(three,mount,rock,{layout:context.layout,quality:context.quality});return {group:mount,dispose(){handle.dispose();}};},
    bank(options,context){const mount=root(three),treeAnchors=(context.placements.sakura??[]).map(p=>({x:positionOf(p).x,z:positionOf(p).z,radius:p.rootRadius}));for(const p of context.placements.willow??[]){const q=positionOf(p);treeAnchors.push({x:q.x,z:q.z,radius:p.rootRadius});}const handle=bank.buildBankInstances(three,mount,{assets:bankAssets,layout:context.layout,quality:context.quality,paths,treeAnchors});if(handle.missing?.length){handle.dispose();throw new Error('bank dressing assets missing: '+handle.missing.join(', '));}return {group:mount,dispose(){handle.dispose();}};}
  };
}
