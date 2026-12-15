// A render readiness check is not an art-direction approval.
export function reviewReadiness(data,{style='paradise',quality='Medium',scanEnabled=true,pondEnabled=true,skyOnly=false}={}){
 const problems=[];
 if(skyOnly)problems.push('Return to the garden camera');
 if(style!=='paradise')problems.push('Select Enchanted Paradise');
 if(quality==='Low')problems.push('Select Medium or High to load scanned assets');
 if(!scanEnabled||!pondEnabled)problems.push('Enable scan and pond upgrades');
 if(data.engineError||data.motionState==='context-lost')problems.push('Graphics engine unavailable');
 if(!Number.isFinite(Number(data.readyFrames))||Number(data.readyFrames)<2)problems.push('Waiting for two current-scene frames after assets load');
 if(data.pondSurface!=='enhanced'||data.waterDistortionTuned!=='true')problems.push('Waiting for enhanced water');
 if(data.koiCount!=='8'||data.koiModel!=='enhanced')problems.push('Enhanced eight-koi school not ready');
 if(!/^6\/6$/.test(data.pbr||''))problems.push('Waiting for all six required PBR maps');
 let scans;try{scans=JSON.parse(data.scanShore||'null')}catch{}
 if(!(scans?.rocks>0&&scans?.ferns>0))problems.push('Waiting for scanned rocks and ferns');
 if(!(Number(data.woodlandSpecies)>0&&Number(data.meadowBlades)>0))problems.push('Forest or meadow not ready');
 return {ready:problems.length===0,problems};
}

// Count consecutive completed frames only after the current scene's required assets
// are ready. Rebuilding or switching settings invalidates all earlier evidence.
export function createReviewEvidence(){
 let frames=0,signature=null;
 return {reset(){frames=0;signature=null;},complete(data,options={},sceneSignature=''){
  const next=String(sceneSignature);
  if(next!==signature){frames=0;signature=next;}
  const assets=reviewReadiness({...data,readyFrames:'2'},options);
  frames=assets.ready?frames+1:0;
  return frames;
 },get frames(){return frames;}};
}
