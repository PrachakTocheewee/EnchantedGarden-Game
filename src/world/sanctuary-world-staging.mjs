import {createSanctuaryFeatureBuilders} from './sanctuary-feature-bridge.mjs';
import {createSanctuaryGardenStaging} from './sanctuary-garden-staging.mjs';

// Single composition seam: real Three.js feature modules -> guarded world staging.
// Caller supplies verified licensed meshes/materials; this module never invents assets.
export function createSanctuaryWorldStaging({
  three,scene,features,materials,layout,placements,
  bankAssets,bankAssetManifest,shoreMaterials,
  paths=[],quality='High',isPlacementClear,wind={x:1,z:0,strength:0},
  dayPhase=0,onDiagnostic=()=>{}
}={}){
  if(!scene)throw new TypeError('scene is required');
  const builders=createSanctuaryFeatureBuilders({
    three,parent:scene,features,materials,layout,quality,paths,
    bankAssets,bankAssetManifest,shoreMaterials
  });
  const staging=createSanctuaryGardenStaging({
    scene,builders,placements,materials,layout,quality,isPlacementClear,
    paths,wind,dayPhase,onDiagnostic
  });
  return {
    builders,
    update(dt,environment){return staging.update(dt,environment);},
    dispose(){return staging.dispose();},
    get diagnostics(){return staging.diagnostics;}
  };
}
