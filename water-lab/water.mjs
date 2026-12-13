import {valley,pondDepth,pondRadius} from '../3d-lab/valley-600-layout.mjs';
import {createKoiSwim,fillKoiWake} from '../3d-lab/koi-native-swim.mjs';

const step=1/60;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const radius=f=>.58*f.profile.scale;

// Sample in world metres. The same centreline drives the water mesh and ascent.
export function sampleRoute(route,u,out={},reverse=false){
 const pts=route.points, n=pts.length-1;
 const s=clamp(reverse?1-u:u,0,1)*n,i=Math.min(n-1,Math.floor(s));
 const a=pts[i],b=pts[i+1],t=s-i;
 out.x=a.x+(b.x-a.x)*t;
 out.y=a.y+(b.y-a.y)*t;
 out.z=a.z+(b.z-a.z)*t;
 out.heading=Math.atan2(b.z-a.z,b.x-a.x)+(reverse?Math.PI:0);
 return out;
}

export function createWaterLab({rocks=[],anchors,layout=valley}={}){
 const swim=createKoiSwim({layout,anchors}),fish=swim.fish,p=layout.pond;
 const old=new Float64Array(fish.length*2);
 const rings=new Float32Array(8*4),wakes=new Float32Array(4*4);
 let clock=0,acc=0,cursor=0;
 for(const r of rocks){
  if(!(r.radius>0)||![r.radius,r.x,r.z].every(Number.isFinite))throw Error('Invalid rock');
 }
 for(const [i,f] of fish.entries()){
  f.temperament=.65+i*.065;
  if(blocked(f))throw Error('Obstructed anchor '+f.id);
 }
 function blocked(f){
  const size=radius(f);
  for(const r of rocks)if(distance(r,f)<r.radius+size)return true;
  for(const b of fish)if(b!==f&&b.owned&&distance(f,b)<size+radius(b))return true;
  return false;
 }
 // Invoke on surface crossing, not every frame while submerged.
 function touch(x,z,source='player'){
  const strength=source==='dragon'?1.6:source==='fish'?.24:.85;
  if(!Number.isFinite(x)||!Number.isFinite(z)||pondRadius(x,z,layout)>1)return false;
  const k=cursor++%8*4;
  rings[k]=x;rings[k+1]=z;rings[k+2]=0;rings[k+3]=strength;
  return true;
 }
 function steer(f,i){
  const hx=Math.cos(f.heading),hz=Math.sin(f.heading);
  let x=0,z=0;
  const school=.5+.5*Math.sin(clock*.13+Math.floor(i/4)*2);
  for(let j=0;j<fish.length;j++){
   const b=fish[j];
   if(b===f||!b.owned)continue;
   const d=distance(f,b)||.001;
   const same=Math.floor(j/4)===Math.floor(i/4);
   const k=d<3?-4*(1-d/3):same?school*1.8-.35:0;
   x+=(b.x-f.x)/d*k;z+=(b.z-f.z)/d*k;
   if(same&&d<8){x+=school*Math.cos(b.heading);z+=school*Math.sin(b.heading);}
  }
  for(const r of rocks){
   const d=distance(f,r)||.001,margin=d-r.radius-radius(f);
   if(margin>3)continue;
   const nx=(f.x-r.x)/d,nz=(f.z-r.z)/d;
   const side=hx*nz-hz*nx>0?-1:1;
   const k=(3-margin)*2;
   x+=k*(nx-side*nz);z+=k*(nz+side*nx);
  }
  for(let k=0;k<32;k+=4){
   if(!rings[k+3])continue;
   const dx=f.x-rings[k],dz=f.z-rings[k+1],d=Math.hypot(dx,dz);
   if(d<9){
    const w=6*rings[k+3]*(1-rings[k+2]/3)*(1-d/9)/Math.max(.1,d);
    x+=dx*w;z+=dz*w;
   }
  }
  const angle=Math.atan2(hx*z-hz*x,hx*x+hz*z+1);
  f.heading+=clamp(angle*f.temperament,-1.6,1.6)*step;
 }
 function tick(){
  clock+=step;
  for(let k=2;k<32;k+=4)if(rings[k+1]&&(rings[k]+=step)>=3)rings[k+1]=0;
  for(let i=0;i<fish.length;i++){
   const f=fish[i];if(!f.owned)continue;
   old[2*i]=f.x;old[2*i+1]=f.z;steer(f,i);
  }
  swim.update(step);
  // Reserve all old positions first. Accept moves sequentially so rollback is safe.
  for(const f of fish)if(f.owned){
   f.nextX=f.x;f.nextZ=f.z;
  }
  for(let i=0;i<fish.length;i++){
   const f=fish[i];if(!f.owned)continue;
   f.x=old[i*2];f.z=old[i*2+1];
  }
  for(let i=0;i<fish.length;i++){
   const f=fish[i];if(!f.owned)continue;
   f.x=f.nextX;f.z=f.nextZ;
   if(blocked(f)){f.x=old[i*2];f.z=old[i*2+1];f.heading+=.04;}
   f.y=clamp(f.y,p.level-pondDepth(f.x,f.z,layout)+.16,p.level-.19);
   if(f.y>p.level-.38&&clock>=(f.nextRipple??0)){
    touch(f.x,f.z,'fish');f.nextRipple=clock+2.5;
   }
  }
 }
 function update(dt,camera=p){
  if(!Number.isFinite(dt)||dt<0)throw RangeError('Invalid dt');
  acc+=Math.min(.25,dt);
  while(acc+1e-10>=step){tick();acc-=step;}
  fillKoiWake(fish,camera.x,camera.z,wakes,p.level);
  return fish;
 }
 return {fish,rings,wakes,update,touch,setOwned:swim.setOwned,
  ascent:(progress,out)=>sampleRoute(layout.waterfall,progress,out,true)};
}
