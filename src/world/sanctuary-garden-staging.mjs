// Renderer-facing composition seam for approved sanctuary environment modules.
// Geometry, animation and materials remain owned by the injected feature builders.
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
function attach(scene,handle,label,mounted){
  if(!handle) throw new Error(label+' builder returned no handle');
  const object=handle.group ?? handle.mesh ?? handle.object;
  const entry={handle,object};
  // Register ownership before scene.add: if the renderer throws while mounting,
  // the caller's transaction can still remove/dispose this partially-mounted handle.
  mounted.push(entry);
  if(object){ if(typeof scene.add!=='function') throw new TypeError('scene.add required'); scene.add(object); }
  return entry;
}
function rollback(scene,mounted){
  for(let i=mounted.length-1;i>=0;i--){
    const {handle,object}=mounted[i];
    if(object && typeof scene.remove==='function') scene.remove(object);
    if(typeof handle.dispose==='function') handle.dispose();
  }
  mounted.length=0;
}

// Builders are adapters to existing sakura, willow, petal, cliff and bank modules.
// Signature: builder(placementOrOptions, sharedContext) -> {object|group|mesh, update?, dispose?}.
export function createSanctuaryGardenStaging({
  scene, builders, placements, materials, layout, quality='High',
  isPlacementClear, paths=[], onDiagnostic=()=>{}, wind={x:1,z:0,strength:0},
  dayPhase=0
}={}){
  if(!scene || !builders || !placements || !materials || !layout)
    throw new TypeError('scene, builders, placements, materials and layout are required');
  for(const key of REQUIRED) if(typeof builders[key]!=='function')
    throw new TypeError('missing existing '+key+' builder');
  if(!Array.isArray(paths)) throw new TypeError('paths must be an array of world-space path contracts');
  for(let i=0;i<paths.length;i++){
    const path=paths[i];
    if(!Array.isArray(path?.points)||path.points.length<2||!Number.isFinite(path.width??3)||((path.width??3)<=0))
      throw new TypeError('paths['+i+'] must provide at least two points and a positive width');
    for(const point of path.points) assertPoint(point,'paths['+i+'] point');
  }
  if(!['Low','Medium','High'].includes(quality)) throw new RangeError('unknown quality tier');
  if(!wind || ![wind.x,wind.z,wind.strength].every(Number.isFinite) || !Number.isFinite(dayPhase))
    throw new TypeError('finite shared wind and dayPhase are required');

  const sakura=placements.sakura ?? [], willow=placements.willow ?? [];
  const accepted=[];
  for(let i=0;i<sakura.length;i++){const p=sakura[i];assertClear(p.position,p.rootRadius,isPlacementClear,'sakura['+i+']');accepted.push({kind:'sakura',placement:p});}
  for(let i=0;i<willow.length;i++){const p=willow[i];assertClear(p.position,p.rootRadius,isPlacementClear,'willow['+i+']');accepted.push({kind:'willow',placement:p});}

  const mounted=[], clock={elapsed:0,frame:0};
  let disposed=false;
  const context={scene,layout,materials,quality,placements,paths,protectedPlacements:accepted,
    // One shared wind/time contract prevents sakura, willow and petals drifting out of phase.
    environment:{wind:{x:wind.x,z:wind.z,strength:wind.strength},dayPhase},
    clock
  };
  const invoke=(name,args)=>{
    const handle=builders[name](...args,context);
    attach(scene,handle,name,mounted);
    onDiagnostic({type:'mounted',module:name});
    return handle;
  };
  try{
    const trees=[];
    for(const item of accepted) trees.push(invoke(item.kind,[item.placement]));
    const petals=invoke('petals',[{sakura:trees.filter((_,i)=>accepted[i].kind==='sakura'),layout,quality,anchors:sakura.map(p=>p.position)}]);
    const cliffs=invoke('cliffs',[{layout,quality,protectedPlacements:accepted}]);
    const bank=invoke('bank',[{layout,quality,protectedPlacements:accepted,cliffHandle:cliffs}]);
    return {
      update(dt,environment={}){
        if(disposed) throw new Error('sanctuary staging is disposed');
        if(!Number.isFinite(dt)||dt<0) throw new RangeError('invalid frame delta');
        const nextWind=environment.wind ?? context.environment.wind;
        const nextDay=environment.dayPhase ?? context.environment.dayPhase;
        if(!nextWind || ![nextWind.x,nextWind.z,nextWind.strength].every(Number.isFinite) || !Number.isFinite(nextDay))
          throw new TypeError('invalid shared environment frame');
        clock.elapsed+=dt; clock.frame++;
        context.environment={...environment,wind:{x:nextWind.x,z:nextWind.z,strength:nextWind.strength},dayPhase:nextDay};
        for(const item of mounted) if(typeof item.handle.update==='function')
          item.handle.update(dt,context.environment,clock);
      },
      dispose(){if(disposed)return;disposed=true;rollback(scene,mounted);},
      diagnostics:{treeCount:trees.length,petals:!!petals,cliffs:!!cliffs,bank:!!bank,quality,sharedEnvironment:true}
    };
  }catch(error){rollback(scene,mounted);throw error;}
}
