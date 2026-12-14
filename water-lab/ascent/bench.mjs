import {createWaterLab} from '../water.mjs';
// Measures CPU simulation only. No GPU work or dragon mesh.
for(const dragons of [0,3]){
  const lab=createWaterLab({rocks:[{x:39,z:36,radius:1.4},{x:41,z:51,radius:2}]});
  const times=[];
  for(let batch=-4;batch<30;batch++){
    const start=performance.now();
    for(let i=0;i<240;i++){
      if(i%30===0)for(let j=0;j<dragons;j++){
        const f=lab.fish[j];
        lab.touch(f.x+1,f.z,'dragon');
      }
      lab.update(1/60);
    }
    if(batch>=0)times.push((performance.now()-start)/240);
  }
  times.sort((a,b)=>a-b);
  console.log({dragons,medianMsPerTick:(times[14]+times[15])/2,p95BatchMsPerTick:times[28]});
}
