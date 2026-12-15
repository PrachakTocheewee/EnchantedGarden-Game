// Adapts the existing sanctuary feature modules to the world-owned staging seam.
// Geometry remains owned by the feature modules; shared materials/assets remain caller-owned.
function need(value,label){if(!value)throw new TypeError('missing '+label);}
function root(T){return new T.Group();}
function positionOf(placement){return placement.position ?? placement;}
function validateBankAssets(assets,manifest){
  need(assets,'licensed bank asset set');need(manifest,'bank asset provenance manifest');
  const kinds=['rock','moss','fern','sedge','root','gravel'];
  for(const kind of kinds){
    const variants=assets[kind],records=manifest[kind];
    if(!Array.isArray(variants)||!variants.length)throw new Error('missing bank dressing asset variants: '+kind);
    if(!Array.isArray(records)||records.length<variants.length)throw new Error('missing bank asset provenance: '+kind);
    variants.forEach((asset,i)=>{
      if(!asset?.geometry)throw new TypeError('bank asset geometry missing: '+kind+'['+i+']');
      const record=records[i];
      if(!record?.source||!record?.license)throw new Error('bank asset source/license not recorded: '+kind+'['+i+']');
    });
  }
}
export function createSanctuaryFeatureBuilders({
  three,parent,features,materials,layout,quality='High',paths=[],bankAssets={},bankAssetManifest={},shoreMaterials={}
}={}){
  need(three,'Three.js namespace');need(parent,'scene parent');need(features,'feature module set');need(materials,'shared material set');need(layout,'approved valley layout');
  for(const key of ['sakura','willow','petals','cliffs','bank'])need(features[key],key+' feature module');
  const {sakura,willow,petals,cliffs,bank}=features;
  const bark=need(materials.bark,'shared bark material'),leaf=need(materials.leaf,'shared leaf material');
  const blossom=need(materials.blossom,'shared blossom material'),rock=need(materials.rock,'shared rock material');
  validateBankAssets(bankAssets,bankAssetManifest);
  const bankVariants=Object.fromEntries(Object.entries(bankAssets).map(([kind,variants])=>[
    kind,variants.map((asset,i)=>({
      ...asset,
      // The reusable wet/dry shore PBR material wins over asset-local preview material.
      // Source geometry is never mutated; material ownership stays with the caller.
      material:shoreMaterials[kind]??asset.material,
      provenance:bankAssetManifest[kind][i]
    }))
  ]));
  for(const [kind,variants] of Object.entries(bankVariants))for(const [i,asset] of variants.entries())
    need(asset.material,'shore PBR material for '+kind+'['+i+']');
  let sakuraHandle=null,sakuraMounted=false;
  return {
    sakura(placement,context){
      const mount=root(three),ownsPair=!sakuraHandle;
      if(ownsPair){
        sakuraHandle=sakura.buildSignatureSakura(three,mount,{layout:context.layout,quality:context.quality,barkMaterial:bark,blossomMaterial:blossom});
        sakuraMounted=true;
      }
      return {group:mount,update(dt,env,clock){if(ownsPair)sakuraHandle?.updateWind(clock.elapsed,env.wind.strength);},dispose(){if(ownsPair&&sakuraMounted){sakuraHandle.dispose();sakuraHandle=null;sakuraMounted=false;}}};
    },
    willow(placement,context){
      const mount=root(three),p=positionOf(placement);
      const handle=willow.buildWillow(three,mount,{seed:placement.seed??79,height:placement.height??13,quality:context.quality,barkMaterial:bark,leafMaterial:leaf});
      handle.group.position.set(p.x,p.y,p.z);
      return {group:mount,update(dt,env,clock){handle.updateWind(clock.elapsed,env.wind.strength);},dispose(){handle.dispose();}};
    },
    petals(options,context){
      const mount=root(three),pair=sakuraHandle?.pair??[];
      const handle=petals.buildSakuraPetals(three,mount,pair,{layout:context.layout,quality:context.quality,blossomMaterial:blossom});
      return {group:mount,update(dt,env){handle.update(dt,{wind:env.wind.strength});},dispose(){handle.dispose();}};
    },
    cliffs(options,context){
      const mount=root(three),handle=cliffs.buildWaterfallCliffs(three,mount,rock,{layout:context.layout,quality:context.quality});
      return {group:mount,dispose(){handle.dispose();}};
    },
    bank(options,context){
      const mount=root(three),treeAnchors=(context.placements.sakura??[]).map(p=>({x:positionOf(p).x,z:positionOf(p).z,radius:p.rootRadius}));
      for(const p of context.placements.willow??[]){const q=positionOf(p);treeAnchors.push({x:q.x,z:q.z,radius:p.rootRadius});}
      const handle=bank.buildBankInstances(three,mount,{assets:bankVariants,layout:context.layout,quality:context.quality,paths,treeAnchors});
      if(handle.missing?.length){handle.dispose();throw new Error('bank dressing assets missing: '+handle.missing.join(', '));}
      return {group:mount,dispose(){handle.dispose();}};
    }
  };
}
