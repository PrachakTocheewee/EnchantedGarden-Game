// Renderer-facing composition seam for the approved sanctuary modules.
// This file deliberately owns no tree, petal, cliff, shore or water geometry.
// The integration branch supplies those builders; callers inject them here.
const REQUIRED = ['sakura','willow','petals','cliffs','bank'];

function assertPoint(point,label){
  if(!point || ![point.x,point.y,point.z].every(Number.isFinite))
    throw new TypeError(label+' must have finite world coordinates');
}
function assertClear(point, radius, isPlacementClear, label){
  assertPoint(point,label);
  if(!Number.isFinite(radius) || radius<0) throw new RangeError(label+' has invalid root radius');
  if(typeof isPlacementClear!=='function') throw new TypeError('isPlacementClear callback required');
  if(!isPlacementClear(point,radius)) throw new RangeError(label+' intersects a protected path, water channel or Dragon Gate clearance');
}
function attach(scene,handle,label){
  if(!handle) throw new Error(label+' builder returned no handle');
  const object=handle.group ?? handle.mesh ?? handle.object;
  if(object){ if(typeof scene.add!=='function') throw new TypeError('scene.add required'); scene.add(object); }
  return {handle,object};
}

// builders are thin calls into the existing sakura/willow/petal/cliff/bank
// modules. Each builder returns {group|mesh|object, update?, dispose?}.
export function createSanctuaryGardenStaging({
  scene, builders, placements, materials, layout, quality='High',
  isPlacementClear, onDiagnostic=()=>{}
}={}){
  if(!scene || !builders || !placements || !materials || !layout)
    throw new TypeError('scene, builders, placements, materials and layout are required');
  for(const key of REQUIRED) if(typeof builders[key]!=='function')
    throw new TypeError('missing existing '+key+' builder');
  if(!['Low','Medium','High'].includes(quality)) throw new RangeError('unknown quality tier');
  const {sakura=[],willow=[]}=placements;
  const accepted=[];
  for(let i=0;i<sakura.length;i++) { const p=sakura[i]; assertClear(p.position,p.rootRadius,isPlacementClear,'sakura['+i+']'); accepted.push(['sakura',p]); }
  for(let i=0;i<willow.length;i++) { const p=willow[i]; assertClear(p.position,p.rootRadius,isPlacementClear,'willow['+i+']'); accepted.push(['willow',p]); }

  const mounted=[];
  const context={scene,layout,materials,quality};
  const invoke=(name,args)=>{
    const handle=builders[name](...args,context);
    mounted.push(attach(scene,handle,name));
    onDiagnostic({type:'mounted',module:name});
    return handle;
  };
  try{
    const trees=[];
    for(const [kind,p] of accepted) trees.push(invoke(kind,[p]));
    const petals=invoke('petals',[{sakura:trees.filter((_,i)=>accepted[i][0]==='sakura'),layout,quality}]);
    const cliffs=invoke('cliffs',[{layout,quality}]);
    const bank=invoke('bank',[{layout,quality,protectedPlacements:accepted}]);
    return {
      update(dt,environment={}){
        if(!Number.isFinite(dt)||dt<0) throw new RangeError('invalid frame delta');
        for(const item of mounted) if(typeof item.handle.update==='function') item.handle.update(dt,environment);
      },
      dispose(){
        for(let i=mounted.length-1;i>=0;i--){
          const {handle,object}=mounted[i];
          if(object && typeof scene.remove==='function') scene.remove(object);
          if(typeof handle.dispose==='function') handle.dispose();
        }
        mounted.length=0;
      },
      diagnostics:{treeCount:trees.length,petals:!!petals,cliffs:!!cliffs,bank:!!bank,quality}
    };
  }catch(error){
    for(let i=mounted.length-1;i>=0;i--){
      const {handle,object}=mounted[i];
      if(object && typeof scene.remove==='function') scene.remove(object);
      if(typeof handle.dispose==='function') handle.dispose();
    }
    throw error;
  }
}
