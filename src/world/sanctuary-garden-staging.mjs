import {createSanctuaryPlacementGuard} from './sanctuary-placement-guard.mjs';

const REQUIRED=['sakura','willow','petals','cliffs','bank'];
function assertPoint(p,label){if(!p||![p.x,p.y,p.z].every(Number.isFinite))throw new TypeError(label+' must have finite world coordinates');}
function assertClear(p,r,guard,label){assertPoint(p,label);if(!Number.isFinite(r)||r<0)throw new RangeError(label+' has invalid root radius');if(typeof guard!=='function')throw new TypeError('isPlacementClear callback required');if(!guard(p,r))throw new RangeError(label+' intersects a protected path, water channel or Dragon Gate clearance');}
function attach(scene,handle,label,mounted){if(!handle)throw new Error(label+' builder returned no handle');const object=handle.group??handle.mesh??handle.object;const entry={handle,object};mounted.push(entry);if(object){if(typeof scene.add!=='function')throw new TypeError('scene.add required');scene.add(object);}return entry;}
function rollback(scene,mounted){for(let i=mounted.length-1;i>=0;i--){const {handle,object}=mounted[i];if(object&&typeof scene.remove==='function')scene.remove(object);if(typeof handle.dispose==='function')handle.dispose();}mounted.length=0;}
function cliffKeepOutPaths(cliffs){
 const sites=cliffs?.sites??[];
 if(!Array.isArray(sites))throw new TypeError('waterfall cliff sites must be an array');
 return sites.flatMap((site,i)=>{
  if(!site||![site.x,site.z,site.base,site.width,site.depth].every(Number.isFinite)||site.width<=0||site.depth<=0)
   throw new TypeError('waterfall cliff site '+i+' has invalid world footprint');
  const radius=Math.hypot(site.width,site.depth)+1.25;
  const common={width:radius*2};
  return [
   {id:'waterfall-cliff-keepout-'+site.seed,...common,points:[{x:site.x-radius,y:site.base,z:site.z},{x:site.x+radius,y:site.base,z:site.z}]},
   {id:'waterfall-cliff-keepout-cross-'+site.seed,...common,points:[{x:site.x,y:site.base,z:site.z-radius},{x:site.x,y:site.base,z:site.z+radius}]}
  ];
 });
}

// Cliff footprints are resolved before tree placement so roots cannot be buried
// inside the waterfall support geometry. The same keep-outs flow to bank dressing.
export function createSanctuaryGardenStaging({scene,builders,placements,materials,layout,quality='High',isPlacementClear,paths=[],onDiagnostic=()=>{},wind={x:1,z:0,strength:0},dayPhase=0}={}){
 if(!scene||!builders||!placements||!materials||!layout)throw new TypeError('scene, builders, placements, materials and layout are required');
 for(const key of REQUIRED)if(typeof builders[key]!=='function')throw new TypeError('missing existing '+key+' builder');
 if(!Array.isArray(paths))throw new TypeError('paths must be an array');
 const normalizedPaths=paths.map((path,i)=>{
  if(!Array.isArray(path?.points)||path.points.length<2||!Number.isFinite(path.width??3)||(path.width??3)<=0)throw new TypeError('paths['+i+'] must provide at least two points and a positive width');
  for(const p of path.points)assertPoint(p,'paths['+i+'] point');
  return path.width===undefined?{...path,width:3}:path;
 });
 if(!['Low','Medium','High'].includes(quality))throw new RangeError('unknown quality tier');
 if(!wind||![wind.x,wind.z,wind.strength].every(Number.isFinite)||!Number.isFinite(dayPhase))throw new TypeError('finite shared wind and dayPhase are required');
 const mounted=[],clock={elapsed:0,frame:0};let disposed=false;
 const invoke=(name,args,context)=>{const handle=builders[name](...args,context);attach(scene,handle,name,mounted);onDiagnostic({type:'mounted',module:name});return handle;};
 try{
  // The actual cliff builder supplies footprints; never approximate them from
  // a generic terrain radius or a hand-authored placeholder.
  const cliffContext={scene,layout,materials,quality,placements,paths:normalizedPaths,protectedPlacements:[],environment:{wind:{x:wind.x,z:wind.z,strength:wind.strength},dayPhase},clock};
  const cliffs=invoke('cliffs',[{layout,quality,protectedPlacements:[]}],cliffContext);
  const guardedPaths=[...normalizedPaths,...cliffKeepOutPaths(cliffs)];
  const placementGuard=isPlacementClear??createSanctuaryPlacementGuard({layout,paths:guardedPaths});
  if(typeof placementGuard!=='function')throw new TypeError('isPlacementClear must be a function');
  const sakura=placements.sakura??[],willow=placements.willow??[],accepted=[];
  for(let i=0;i<sakura.length;i++){const p=sakura[i];assertClear(p.position,p.rootRadius,placementGuard,'sakura['+i+']');accepted.push({kind:'sakura',placement:p});}
  for(let i=0;i<willow.length;i++){const p=willow[i];assertClear(p.position,p.rootRadius,placementGuard,'willow['+i+']');accepted.push({kind:'willow',placement:p});}
  const context={...cliffContext,paths:guardedPaths,protectedPlacements:accepted};
  const trees=[];for(const item of accepted)trees.push(invoke(item.kind,[item.placement],context));
  const petals=invoke('petals',[{sakura:trees.filter((_,i)=>accepted[i].kind==='sakura'),layout,quality,anchors:sakura.map(p=>p.position)}],context);
  const bank=invoke('bank',[{layout,quality,protectedPlacements:accepted,cliffHandle:cliffs}],context);
  return {update(dt,environment={}){if(disposed)throw new Error('sanctuary staging is disposed');if(!Number.isFinite(dt)||dt<0)throw new RangeError('invalid frame delta');const nextWind=environment.wind??context.environment.wind,nextDay=environment.dayPhase??context.environment.dayPhase;if(!nextWind||![nextWind.x,nextWind.z,nextWind.strength].every(Number.isFinite)||!Number.isFinite(nextDay))throw new TypeError('invalid shared environment frame');clock.elapsed+=dt;clock.frame++;context.environment={...environment,wind:{x:nextWind.x,z:nextWind.z,strength:nextWind.strength},dayPhase:nextDay};for(const item of mounted)if(typeof item.handle.update==='function')item.handle.update(dt,context.environment,clock);},dispose(){if(disposed)return;disposed=true;rollback(scene,mounted);},diagnostics:{treeCount:trees.length,petals:!!petals,cliffs:!!cliffs,bank:!!bank,quality,sharedEnvironment:true,automaticPlacementGuard:!isPlacementClear}};
 }catch(error){rollback(scene,mounted);throw error;}
}
