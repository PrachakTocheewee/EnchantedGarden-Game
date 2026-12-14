// Sanctuary fauna poses, metres/radians. Candidate for existing GLB rig adapter.
// Different locomotion by species, never drives koi or dragon transformation.
import {valley,pondDepth,pondRadius} from './valley-600-layout.mjs';
import {inDragonClearance} from './central-pond-geometry.mjs';
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
export const faunaProfiles=Object.freeze({
 turtle:{count:3,length:.24,depth:[.65,1.45],radius:2.2,period:90,mode:'paddle'},
 'softshell-turtle':{count:2,length:.29,depth:[.8,1.65],radius:1.5,period:120,mode:'bottom-swim'},
 frog:{count:6,length:.065,depth:[.20,.42],radius:.30,period:18,mode:'frog-kick'},
 'freshwater-shrimp':{count:12,length:.043,depth:[.55,1.8],radius:.18,period:30,mode:'crawl'},
 'freshwater-crab':{count:6,length:.065,depth:[.25,.65],radius:.45,period:32,mode:'sidewalk'},
 medaka:{count:24,length:.034,depth:[.85,2.3],radius:1.2,period:24,mode:'shoal'},
 tadpole:{count:8,length:.027,depth:[.35,.85],radius:.35,period:15,mode:'tail-wave'},
 snail:{count:6,length:.024,depth:[.4,1.2],radius:.08,period:240,mode:'glide'}
});
function safe(x,z,layout,margin){
 if(pondRadius(x,z,layout)>=1||inDragonClearance(x,z,layout))return false;
 if(pondDepth(x,z,layout)<margin)return false;
 return true;
}
// All members use deterministic anchors; medaka gather in small shoals.
export function faunaAnchors(layout=valley){
 const p=layout.pond,out=[];let serial=0;
 for(const [species,profile] of Object.entries(faunaProfiles)){
  const centers=[];
  const groups=species==='medaka'?Math.ceil(profile.count/6):profile.count;
  for(let j=0;j<groups;j++){
   let anchor=null;
   for(let attempt=0;attempt<720;attempt++){
    const n=serial*71+attempt,a=n*2.399963229728653,r=.64+.34*((n*0.61803398875)%1);
    const x=p.x+p.rx*r*Math.cos(a),z=p.z+p.rz*r*Math.sin(a),d=pondDepth(x,z,layout);
    if(d<profile.depth[0]||d>profile.depth[1]||!safe(x,z,layout,profile.depth[0]))continue;
    if(out.some(q=>Math.hypot(x-q.x,z-q.z)<(species==='medaka'?4:1.1)))continue;
    // Check entire local orbit; avoid shallow edges and waterfall clearance.
    let ok=true;
    for(let k=0;k<16;k++){const t=k*TAU/16;if(!safe(x+profile.radius*Math.cos(t),z+profile.radius*Math.sin(t),layout,.13)){ok=false;break;}}
    if(ok){anchor={x,z};break;}
   }
   if(!anchor)throw new Error('No suitable habitat for '+species);
   centers.push(anchor);serial++;
   const members=species==='medaka'?Math.min(6,profile.count-j*6):1;
   for(let k=0;k<members;k++){
    const offset=species==='medaka'?.13+.035*(k%2):0,angle=k*TAU/6;
    const x=anchor.x+offset*Math.cos(angle),z=anchor.z+offset*Math.sin(angle);
    out.push({id:species+'-'+(j*members+k),species,x,z,phase:serial*1.618,member:k,profile});
   }
  }
 }
 return out;
}
// Mutable pose fields can be reused each frame. Limbs are model-local angles,
// not world rotations; adapter must map them to the corresponding rig axes.
export function faunaPose(anchor,seconds,layout=valley,out={}){
 if(!Number.isFinite(seconds))throw new RangeError('invalid time');
 const {profile:p,species}=anchor,t=seconds*TAU/p.period+anchor.phase;
 const radius=p.radius,member=anchor.member;
 const a=t+.18*Math.sin(t*.7),x=anchor.x+radius*Math.cos(a),z=anchor.z+radius*.67*Math.sin(a);
 const bed=layout.pond.level-pondDepth(x,z,layout),surface=layout.pond.level;
 const kick=TAU*seconds*(species==='frog'?1.6:.85)+anchor.phase;
 const pulse=.5+.5*Math.sin(kick),cycle=((seconds+anchor.phase)%p.period+p.period)%p.period/p.period;
 let y=bed+p.length*.32,heading=Math.atan2(.67*Math.cos(a),-Math.sin(a)),pitch=0,roll=0,limb=0,tail=0,claw=0,antenna=0,neck=0;
 if(p.mode==='paddle'){y=surface-.26-.17*(.5+.5*Math.sin(t));limb=.42*Math.sin(kick);pitch=.045*Math.sin(kick);neck=.09*Math.sin(t);}
 else if(p.mode==='bottom-swim'){y=bed+.16+.10*pulse;limb=.55*Math.sin(kick);neck=.16*Math.sin(t);pitch=.035*Math.cos(kick);}
 else if(p.mode==='frog-kick'){const burst=smooth((cycle-.20)/.08)*(1-smooth((cycle-.40)/.09));y=surface-.045-.08*(1-burst);limb=burst*(.8+.46*Math.sin(kick));pitch=.12*burst*Math.sin(kick);}
 else if(p.mode==='crawl'){limb=.32*Math.sin(kick*3);antenna=.25*Math.sin(kick*.73);tail=.13*Math.sin(kick);}
 else if(p.mode==='sidewalk'){heading+=Math.PI/2;limb=.4*Math.sin(kick*2.5);claw=.20+.15*pulse;}
 else if(p.mode==='shoal'){y=surface-.26-.12*Math.sin(t+member*.18);tail=.48*Math.sin(kick*3+member*.45);roll=.05*Math.cos(kick);}
 else if(p.mode==='tail-wave'){y=surface-.13-.045*Math.sin(t);tail=.68*Math.sin(kick*3.4);}
 const clearance=Math.max(.008,p.length*.16);
 out.x=x;out.z=z;out.y=clamp(y,bed+clearance,surface-clearance);
 out.heading=heading;out.pitch=pitch;out.roll=roll;out.leftLimb=limb;out.rightLimb=-limb;
 out.tail=tail;out.claw=claw;out.antenna=antenna;out.neck=neck;
 return out;
}
export function createFaunaMotion(layout=valley){
 const anchors=faunaAnchors(layout),poses=anchors.map(a=>faunaPose(a,0,layout));
 return {anchors,poses,update(seconds){for(let i=0;i<anchors.length;i++)faunaPose(anchors[i],seconds,layout,poses[i]);return poses;}};
}
