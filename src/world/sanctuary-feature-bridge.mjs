// Adapts the existing sanctuary feature modules to the world-owned staging seam.
function need(value,label){if(!value)throw new TypeError('missing '+label);return value;}
const FEATURE_METHODS=Object.freeze({
  sakura:'buildSignatureSakura',willow:'buildWillow',petals:'buildSakuraPetals',
  cliffs:'buildWaterfallCliffs',bank:'buildBankInstances'
});
function validateFeatureContracts(features){
  for(const [name,method] of Object.entries(FEATURE_METHODS)){
    const module=need(features[name],name+' feature module');
    if(typeof module[method]!=='function')
      throw new TypeError(name+' feature module must expose '+method+'()');
  }
}
function root(T){return new T.Group();}
function mountHandle(mount,handle,label){
  const object=handle?.group??handle?.mesh??handle?.object;
  if(!object)return;
  // Feature modules may mount themselves; mount only detached roots to avoid duplicates.
  if(object.parent===mount)return;
  if(Array.isArray(mount.children)&&mount.children.includes(object))return;
  if(typeof mount.add!=='function')throw new TypeError(label+' mount requires Group.add');
  mount.add(object);
}
function positionOf(placement){return placement.position ?? placement;}
function assertSakuraAnchors(layout,placements,pair){
  const expected=layout?.sakura,actual=placements?.sakura;
  if(!Array.isArray(expected)||expected.length!==2||!Array.isArray(actual)||actual.length!==2||!Array.isArray(pair)||pair.length!==2)
    throw new Error('signature sakura requires exactly two layout, guarded placement and built-tree anchors');
  for(let i=0;i<2;i++){
    const p=positionOf(actual[i]),tree=pair[i]?.position;
    if(!tree||![tree[0],tree[2],p.x,p.z,expected[i].x,expected[i].z].every(Number.isFinite))
      throw new TypeError('signature sakura anchor '+i+' is missing finite world coordinates');
    const tolerance=.05;
    if(Math.hypot(p.x-expected[i].x,p.z-expected[i].z)>tolerance||Math.hypot(tree[0]-p.x,tree[2]-p.z)>tolerance)
      throw new RangeError('signature sakura placement does not match guarded layout anchor '+i);
  }
}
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
      if(!record?.source||!record?.license||!record?.version)
        throw new Error('bank asset source/license/version not recorded: '+kind+'['+i+']');
      const license=String(record.license).trim();
      const allowed=['CC0-1.0','CC-BY-4.0','CC-BY-3.0'];
      if(!allowed.includes(license))
        throw new Error('bank asset license is not approved for redistribution: '+kind+'['+i+'] ('+license+')');
      if(license!=='CC0-1.0'&&!String(record.attribution??'').trim())
        throw new Error('bank asset attribution is required: '+kind+'['+i+']');
    });
  }
}
export function createSanctuaryFeatureBuilders({
  three,parent,features,materials,layout,quality='High',paths=[],bankAssets={},bankAssetManifest={},shoreMaterials={}
}={}){
  need(three,'Three.js namespace');need(parent,'scene parent');need(features,'feature module set');need(materials,'shared material set');need(layout,'approved valley layout');
  validateFeatureContracts(features);
  const {sakura,willow,petals,cliffs,bank}=features;
  const bark=need(materials.bark,'shared bark material'),leaf=need(materials.leaf,'shared leaf material');
  const blossom=need(materials.blossom,'shared blossom material'),rock=need(materials.rock,'shared rock material');
  validateBankAssets(bankAssets,bankAssetManifest);
  const bankVariants=Object.fromEntries(Object.entries(bankAssets).map(([kind,variants])=>[
    kind,variants.map((asset,i)=>({
      ...asset,
      // Reuse one caller-owned wet/dry PBR material per bank category.
      // Geometry and source asset materials are not mutated.
      material:need(shoreMaterials[kind],'shore PBR material for '+kind),
      provenance:bankAssetManifest[kind][i]
    }))
  ]));
  let sakuraHandle=null,sakuraMounted=false;
  return {
    sakura(placement,context){
      const mount=root(three),ownsPair=!sakuraHandle;
      if(ownsPair){
        sakuraHandle=sakura.buildSignatureSakura(three,mount,{layout:context.layout,quality:context.quality,barkMaterial:bark,blossomMaterial:blossom});
        try{assertSakuraAnchors(context.layout,context.placements,sakuraHandle?.pair);}catch(error){sakuraHandle?.dispose?.();sakuraHandle=null;throw error;}
        sakuraMounted=true;
      }
      return {group:mount,update(dt,env,clock){if(ownsPair)sakuraHandle?.updateWind(clock.elapsed,env.wind.strength);},dispose(){if(ownsPair&&sakuraMounted){sakuraHandle.dispose();sakuraHandle=null;sakuraMounted=false;}}};
    },
    willow(placement,context){
      const mount=root(three),p=positionOf(placement);
      const handle=willow.buildWillow(three,mount,{seed:placement.seed??79,height:placement.height??13,quality:context.quality,barkMaterial:bark,leafMaterial:leaf});
      mountHandle(mount,handle,'willow');
      handle.group.position.set(p.x,p.y,p.z);
      return {group:mount,update(dt,env,clock){handle.updateWind(clock.elapsed,env.wind.strength);},dispose(){handle.dispose();}};
    },
    petals(options,context){
      const mount=root(three),pair=sakuraHandle?.pair??[];
      const handle=petals.buildSakuraPetals(three,mount,pair,{layout:context.layout,quality:context.quality,blossomMaterial:blossom});
      mountHandle(mount,handle,'petals');
      return {group:mount,update(dt,env){handle.update(dt,{wind:env.wind.strength});},dispose(){handle.dispose();}};
    },
    cliffs(options,context){
      const mount=root(three),handle=cliffs.buildWaterfallCliffs(three,mount,rock,{layout:context.layout,quality:context.quality});
      mountHandle(mount,handle,'cliffs');
      return {group:mount,sites:handle.sites??[],dispose(){handle.dispose();}};
    },
    bank(options,context){
      const mount=root(three),treeAnchors=(context.placements.sakura??[]).map(p=>({x:positionOf(p).x,z:positionOf(p).z,radius:p.rootRadius}));
      for(const p of context.placements.willow??[]){const q=positionOf(p);treeAnchors.push({x:q.x,z:q.z,radius:p.rootRadius});}
      const bankPaths=[...(context.paths??paths)];
      // Convert the actual generated cliff footprints into protected path capsules.
      // sanctuaryBankSites already excludes path corridors, so this keeps bank
      // dressing off cliff meshes without modifying the Water team's module.
      const cliffHandle=options?.cliffHandle;
      if(!cliffHandle)throw new Error('bank dressing requires the mounted waterfall cliff handle');
      for(const site of cliffHandle.sites??[]){
        const radius=Math.hypot(site.width,site.depth)+1.25;
        bankPaths.push({
          id:'waterfall-cliff-keepout-'+site.seed,
          width:radius*2,
          points:[{x:site.x-radius,y:site.base,z:site.z},{x:site.x+radius,y:site.base,z:site.z}]
        });
        bankPaths.push({
          id:'waterfall-cliff-keepout-cross-'+site.seed,
          width:radius*2,
          points:[{x:site.x,y:site.base,z:site.z-radius},{x:site.x,y:site.base,z:site.z+radius}]
        });
      }
      const handle=bank.buildBankInstances(three,mount,{assets:bankVariants,layout:context.layout,quality:context.quality,paths:bankPaths,treeAnchors,protectedPlacements:context.protectedPlacements,cliffHandle});
      if(handle.missing?.length){handle.dispose();throw new Error('bank dressing assets missing: '+handle.missing.join(', '));}
      mountHandle(mount,handle,'bank dressing');
      return {group:mount,dispose(){handle.dispose();}};
    }
  };
}
