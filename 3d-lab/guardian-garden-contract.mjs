// Shared dragon/garden integration contract. Draft targets, not visual acceptance.
// No renderer dependency: both the Blender export pipeline and garden runtime
// must agree on metres, Y-up, +Z south, scene lighting and landmark anchors.
export const guardianAssetSpec=Object.freeze({
 version:1,units:'metres',up:'+Y',forward:'+Z',format:'GLB',
 ordinaryLength:14,divineLength:35, // provisional design targets, 2.5x ratio
 material:'glTF metallic-roughness',colorSpace:'sRGB base color; linear data maps',
 textureMax:2048,maxConcurrent:3,
 clips:Object.freeze(['emerge','glide','coil','garden-look','greet','pearl-play','bless','depart']),
 lod:Object.freeze([{distance:0,triangles:24000},{distance:45,triangles:12000},{distance:100,triangles:6000}].map(Object.freeze))
});
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function gameToBlender(v){if(!finite3(v))throw new TypeError('xyz required');return [v[0],-v[2],v[1]];}
export function blenderToGame(v){if(!finite3(v))throw new TypeError('xyz required');return [v[0],v[2],-v[1]];}
// Resolve locations from the current valley layout, never lab coordinates.
export function gardenGuardianAnchors(layout){
 const {pond,gate,crest,foot,zones}=layout;
 if(!pond||!gate||!crest||!foot||!Array.isArray(zones))throw new TypeError('Valley layout required');
 const zone=id=>zones.find(z=>z.id===id);
 const lotus=zone('hidden-lotus'),flowers=zone('hidden-flower-garden');
 const result={
 pond:[pond.x,pond.level,pond.z],
 gate:[gate.x,gate.y+gate.height*.5,gate.z],
 waterfallCrest:[crest.x,crest.y,crest.z],
 waterfallFoot:[foot.x,foot.y,foot.z],
 lotus:lotus?[lotus.x,null,lotus.z]:null,
 flowers:flowers?[flowers.x,null,flowers.z]:null
 };
 // null Y = terrain sample required; do not fly at arbitrary world height.
 for(const [key,v] of Object.entries(result))if(v&&!v.every((x,i)=>Number.isFinite(x)||(i===1&&x===null)))throw new RangeError('Bad anchor '+key);
 return result;
}
// Inherit scene lighting; no asset-baked sun, moon, fog or exposure.
export function guardianEnvironment({sunDirect,moonDirect,ambient,exposure,dayBlend,naturalGlow}){
 const a={sunDirect,moonDirect,ambient,exposure,dayBlend,naturalGlow};
 if(!Object.values(a).every(Number.isFinite))throw new TypeError('Environment light sample required');
 return {...a,usesSharedSky:true,usesSharedWater:true,assetLights:false};
}
export function guardianLod(distance,activeCount=1){
 if(!Number.isFinite(distance)||distance<0||!Number.isInteger(activeCount)||activeCount<1||activeCount>guardianAssetSpec.maxConcurrent)throw new RangeError('Invalid LOD input');
 let level=distance>=100?2:distance>=45?1:0;
 if(activeCount>1)level=Math.min(2,level+1);
 return {level,triangleTarget:guardianAssetSpec.lod[level].triangles};
}
