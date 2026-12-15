// Adapts the existing environment feature modules to sanctuary-garden-staging.
// Modules are injected from the integration layer; this task branch owns no feature geometry.
function need(value,label){if(!value)throw new TypeError('missing '+label);return value;}
function positionOf(placement){return placement.position ?? placement;}
export function createSanctuaryFeatureBuilders({
  three,parent,features,materials,layout,quality='High',paths=[],bankAssets={}
}={}){
  need(three,'Three.js namespace');need(parent,'scene parent');need(features,'feature module set');
  need(materials,'shared material set');need(layout,'approved valley layout');
  for(const key of ['sakura','willow','petals','cliffs','bank'])need(features[key],key+' feature module');
  const {sakura,willow,petals,cliffs,bank}=features;
  const bark=need(materials.bark,'shared bark material');
  const leaf=need(materials.leaf,'shared leaf material');
  const blossom=need(materials.blossom,'shared blossom material');
  const rock=need(materials.rock,'shared rock material');
  const sakuraHandles=[];
  const builders={
    sakura(placement,context){
      const handle=sakura.buildSignatureSakura(three,parent,{
        layout:context.layout,quality:context.quality,barkMaterial:bark,blossomMaterial:blossom
      });
      sakuraHandles.push(handle);
      return {group:handle.group,update(dt,env,clock){handle.updateWind(clock.elapsed,env.wind.strength);},dispose(){handle.dispose();}};
    },
    willow(placement,context){
      const p=positionOf(placement);
      const handle=willow.buildWillow(three,parent,{
        seed:placement.seed ?? 79,height:placement.height ?? 13,quality:context.quality,
        barkMaterial:bark,leafMaterial:leaf
      });
      handle.group.position.set(p.x,p.y,p.z);
      return {group:handle.group,update(dt,env,clock){handle.updateWind(clock.elapsed,env.wind.strength);},dispose(){handle.dispose();}};
    },
    petals(options,context){
      const pair=sakuraHandles.flatMap(handle=>handle.pair ?? []);
      const handle=petals.buildSakuraPetals(three,parent,pair,{
        layout:context.layout,quality:context.quality,blossomMaterial:blossom
      });
      return {mesh:handle.mesh,update(dt,env){handle.update(dt,{wind:env.wind.strength});},dispose(){handle.dispose();}};
    },
    cliffs(options,context){
      const handle=cliffs.buildWaterfallCliffs(three,parent,rock,{layout:context.layout,quality:context.quality});
      return {mesh:handle.mesh,dispose(){handle.dispose();}};
    },
    bank(options,context){
      const treeAnchors=(context.placements.sakura ?? []).map(p=>({x:positionOf(p).x,z:positionOf(p).z,radius:p.rootRadius}));
      for(const p of context.placements.willow ?? []){const q=positionOf(p);treeAnchors.push({x:q.x,z:q.z,radius:p.rootRadius});}
      const handle=bank.buildBankInstances(three,parent,{
        assets:bankAssets,layout:context.layout,quality:context.quality,paths,treeAnchors
      });
      if(handle.missing?.length)throw new Error('bank dressing assets missing: '+handle.missing.join(', '));
      return {dispose(){handle.dispose();}};
    }
  };
  return builders;
}
