// Fixed-step koi locomotion. World +X forward toward +Z, metres.
// The existing morph controller owns transforming fish; never advance them here.
import {valley,pondDepth,pondRadius} from './valley-600-layout.mjs';
import {koiStartAnchors} from './central-pond-geometry.mjs';
import {koiV37} from './environment-v37.mjs';
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const approach=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export function createKoiSwim({layout=valley,anchors=koiStartAnchors(layout),profiles=koiV37}={}){
 const fish=anchors.map((a,i)=>({...a,profile:profiles[i%profiles.length],speed:.31,phase:i*2.399963,turn:0,roll:0,pitch:0,finPhase:i*.71,owned:true}));
 const desired=new Float64Array(fish.length*2),p=layout.pond;
 function step(t,dt){
  for(let i=0;i<fish.length;i++){
   const f=fish[i],k=i*2;if(!f.owned)continue;
   const x=(f.x-p.x)/p.rx,z=(f.z-p.z)/p.rz,r=Math.hypot(x,z);
   const a=f.heading+.24*Math.sin(t*.19+i*1.7)+.16*Math.sin(t*.067+i);
   let vx=Math.cos(a),vz=Math.sin(a);
   // Turn before reaching shallow habitat, rather than teleport at the bank.
   const boundary=clamp((r-.60)/.20,0,1);
   if(r>1e-6){vx-=3.2*boundary*x/r;vz-=3.2*boundary*z/r;}
   for(let j=0;j<fish.length;j++){
    if(i===j||!fish[j].owned)continue;const b=fish[j],dx=f.x-b.x,dz=f.z-b.z,d=Math.hypot(dx,dz);
    if(d>.0001&&d<1.7){const w=(1-d/1.7)*2.1;vx+=w*dx/d;vz+=w*dz/d;}
   }
   desired[k]=Math.atan2(vz,vx);desired[k+1]=clamp(.29+.12*Math.sin(t*.22+i*.83)+.06*Math.sin(t*.41+i),.15,.48);
  }
  for(let i=0;i<fish.length;i++){
   const f=fish[i];if(!f.owned)continue;
   const turnRate=clamp(wrap(desired[i*2]-f.heading)*2.2,-.8,.8);
   f.turn=approach(f.turn,turnRate,5,dt);f.heading=wrap(f.heading+f.turn*dt);
   f.speed=approach(f.speed,desired[i*2+1]*(1-.24*Math.abs(f.turn)),1.5,dt);
   const nx=f.x+Math.cos(f.heading)*f.speed*dt,nz=f.z+Math.sin(f.heading)*f.speed*dt;
   if(pondRadius(nx,nz,layout)<.85&&pondDepth(nx,nz,layout)>.42){f.x=nx;f.z=nz;}
   // Keep continuous yaw even when a safety stop prevents entering shallows.
   else f.speed=Math.max(.12,f.speed*.96);
   const d=pondDepth(f.x,f.z,layout),target=p.level-clamp(f.profile.depth+.14*Math.sin(t*.29+i),.24,Math.max(.24,d-.25));
   const old=f.y;f.y=clamp(approach(f.y,target,1.3,dt),p.level-d+.16,p.level-.14);
   f.pitch=approach(f.pitch,clamp(Math.atan2(f.y-old,Math.max(.001,f.speed*dt)),-.22,.22),3,dt);
   f.roll=approach(f.roll,-f.turn*.16,4,dt);
   f.phase=(f.phase+TAU*(.72+f.speed*2.4)*dt)%TAU;f.finPhase=(f.finPhase+TAU*1.5*dt)%TAU;
  }
 }
 let time=0,acc=0;const h=1/60;
 return {fish,update(dt){
  if(!Number.isFinite(dt)||dt<0)throw new RangeError('invalid dt');
  acc+=Math.min(dt,.25);while(acc+1e-10>=h){time+=h;step(time,h);acc-=h;}return fish;
 },setOwned(id,owned){const f=fish.find(q=>q.id===id);if(f)f.owned=!!owned;}};
}
// Sample in radians/metres; t=0 head, t=1 tail. Reuse out.
// Bones or shader should consume these values, not per-frame geometry rebuilds.
export function koiArticulation(f,t,out){
 const s=clamp(t,0,1),a=s*s,angle=f.phase-TAU*.82*s;
 out.yaw=a*(.38*Math.sin(angle)+.48*f.turn);
 out.lateral=a*(.055*Math.sin(angle)+.06*f.turn);
 out.tailYaw=.56*Math.sin(f.phase-TAU*.96)+.20*f.turn;
 out.pectoralLeft=.22+.18*Math.sin(f.finPhase)-.13*f.turn;
 out.pectoralRight=.22+.18*Math.sin(f.finPhase+.65)+.13*f.turn;
 out.dorsal=.07*Math.sin(f.phase-.7);return out;
}
// Fixed Float32Array vec4 pool: x,z,heading,strength. Only nearby visible wakes.
export function fillKoiWake(fish,cameraX,cameraZ,out,level=0){
 if(!(out instanceof Float32Array)||out.length%4)throw new RangeError('expected packed vec4 Float32Array');
 out.fill(0);const count=out.length/4;
 for(let slot=0;slot<count;slot++){
  let best=-1,bestScore=Infinity;
  for(let i=0;i<fish.length;i++){const f=fish[i],depth=level-f.y;if(!f.owned||depth<0||depth>=1.1)continue;
   let used=false;for(let j=0;j<slot;j++)if(out[j*4]===Math.fround(f.x)&&out[j*4+1]===Math.fround(f.z)){used=true;break;}
   if(used)continue;const score=(f.x-cameraX)**2+(f.z-cameraZ)**2;
   if(score<bestScore){bestScore=score;best=i;}
  }
  if(best<0||bestScore>900)break;const f=fish[best],k=slot*4;
  out[k]=f.x;out[k+1]=f.z;out[k+2]=f.heading;out[k+3]=clamp((1-(level-f.y)/1.1)*f.speed/.45,0,1);
 }return out;
}
