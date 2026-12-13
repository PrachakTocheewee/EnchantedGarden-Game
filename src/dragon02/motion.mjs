// Adapted from feature/dragon-animation-lab rig-v017-divine and guardian-garden-contract.
// Metres, Y up. One continuous spine drives both koi and dragon.
import { valley, terrainHeight, pondRadius } from '../../3d-lab/valley-600-layout.mjs'
const V={add:(a,b)=>a.map((v,i)=>v+b[i]),sub:(a,b)=>a.map((v,i)=>v-b[i]),mul:(a,s)=>a.map(v=>v*s),dot:(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>Math.hypot(...a)};
const {add,sub,mul,dot,cross,norm}=V,unit=(a,f=[1,0,0])=>norm(a)>1e-8?mul(a,1/norm(a)):f,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)),TAU=Math.PI*2;

function uprightFrame(forward,bank=0){const world=[0,1,0],ref=sub(world,mul(forward,dot(world,forward)));let base=unit(ref,[0,0,1]);if(norm(ref)<1e-7)base=unit(sub([0,0,1],mul(forward,forward[2])),[1,0,0]);let side=unit(cross(forward,base),[1,0,0]);base=unit(cross(side,forward),base);bank=clamp(bank,-.52,.52);let up=add(mul(base,Math.cos(bank)),mul(side,Math.sin(bank)));return {forward,dir:forward,up,side:unit(cross(forward,up))};}
export const profiles=[
 [
  "Crimson",
  "#f59a9a",
  "Sakura sweep",
  0.48,
  2,
  0.28,
  2.2
 ],
 [
  "Celestial Flame",
  "#ff8654",
  "Flame corkscrew",
  0.33,
  3.2,
  0.52,
  4
 ],
 [
  "Yin Yang",
  "#d8dbed",
  "Twin-loop balance",
  0.53,
  2.4,
  0.45,
  2.5
 ],
 [
  "Azure",
  "#73d8ee",
  "Waterfall and wave",
  0.64,
  2.5,
  0.19,
  2.6
 ],
 [
  "Wind",
  "#b3ebc4",
  "Ribbon dance",
  0.95,
  3.5,
  0.62,
  3.1
 ],
 [
  "Platinum",
  "#e4f2f3",
  "Precise gate orbit",
  0.2,
  1.6,
  0.14,
  1.6
 ],
 [
  "Golden Emperor",
  "#f3c15a",
  "Majestic crown",
  0.22,
  1.3,
  0.12,
  1.25
 ],
 [
  "Storm",
  "#a2a7ee",
  "Lightning slalom",
  0.42,
  4.6,
  0.65,
  4.5
 ],
 [
  "Frost",
  "#d9f5ff",
  "Still-water glide",
  0.17,
  1.35,
  0.1,
  1.45
 ],
 [
  "Abyss",
  "#b89ddf",
  "Mist serpent",
  0.6,
  1.9,
  0.38,
  1.7
 ],
 [
  "Autumn",
  "#e3a05e",
  "Falling-leaf roll",
  0.73,
  2.1,
  0.78,
  2.4
 ],
 [
  "Jade",
  "#8bd79c",
  "Curious pond guardian",
  0.43,
  2.9,
  0.34,
  3.1
 ],
 [
  "Solar",
  "#ffc965",
  "Solar orbit & pearl",
  0.36,
  1.35,
  0.16,
  1.3
 ],
 [
  "Lunar",
  "#c0d8ff",
  "Moon dance & reflection",
  0.78,
  2.2,
  0.45,
  2.3
 ]
]
const stages=['swim','upstream','transform','coil','glide','greet','rest','swoop','pond','waterfall','turn','depart']
const times=[0,5,8,11,15,19,22,24,26,29,32,35,40]
const clips=['emerge','emerge','emerge','coil','glide','greet','garden-look','glide','pearl-play','bless','glide','depart']

// Hermite interpolation with velocity in metres per second.
function route(keys,t){
 let j=0
 while(j<keys.length-2 && keys[j+1][0]<t) j++
 const [a,b]=[keys[j],keys[j+1]],dt=b[0]-a[0],u=clamp((t-a[0])/dt)
 function slope(i){
  let l=keys[Math.max(0,i-1)],r=keys[Math.min(keys.length-1,i+1)]
  return mul(sub(r.slice(1),l.slice(1)),dt/(r[0]-l[0]))
 }
 return add(mix(a.slice(1),b.slice(1),smooth(u)),
  add(mul(slope(j),u*(1-u)**2),mul(slope(j+1),u*u*(u-1))))
}

export function guardian(id,{variant='A',lane=0,player=[0,2,18],facing=[0,0,-1],
 layout=valley,ground=terrainHeight,eclipse=false}={}){
 const v=['A','B','C'].indexOf(variant)
 if(!Number.isInteger(id)||!profiles[id]||v<0||![-1,0,1].includes(lane)) throw RangeError('guardian selection')
 const [name,color,personality,amp,freq,roll,limb]=profiles[id]
 const kind=id>=12,duration=eclipse?120:kind?60:40
 const {pond,foot,crest,gate}=layout
 const dir=unit([facing[0],0,facing[2]],[0,0,-1])
 const front=add(add(player,mul(dir,kind?19:11)),mul(cross(dir,[0,1,0]),lane*13))
 const [x,y,z]=front,side=v===1?-1:1,r=side*(6+v+amp*3),L=lane*10
 const w=foot.z,h=crest.y,Z=crest.z,X=gate.x+L,Y=pond.level
 const keys=[
 [0,pond.x+L-r,Y-.8,pond.z+10],[3,X+r*.45,Y-.22,w+26],[5,X,Y+1.2,w],
 [7,X-r*.35,h*.56,Z+12],[9,X,h+1,Z+2],[11,X+r*.55,h+5,Z+8],
 [12,X+r,h+7,Z+15],[13,X,h+9,Z+20],[14,X-r,h+11,Z+14],[15,X,h+13,Z+7],
 [17,x+2*r,y+12,z-18],[19,x+r,y+4,z-4],[20.5,x,y+1,z],
 [22,x-r*.5,y+2,z+1],[23,x-r*.7,y+2,z],[24,x-r,y+3,z-2],
 [25,L-r*3,Y+6,pond.z],[26,L-r*2,Y+.55,pond.z+11],[27,L+r,Y+.55,pond.z+8],
 [29,X+r,Y+5,w+6],[30,X,h*.48,Z+14],[31,X-r,h*.8,Z+10],
 [32,X-r*2,h+5,w],[35,L-r*4,h+9,0],[37,L+r,h+23,pond.z+15],
 [39,L+r*6,h+47,-10],[40,L+r*5,h+70,-55]]
 const track=[]
 let distance=0
 for(let i=0;i<=2000;i++){
  const time=i/50,p=route(keys,time)
  if(i) distance+=norm(sub(p,track[i-1].p))
  track.push({p,distance})
 }
 function at(d){
  if(d<0)return add(track[0].p,mul(unit(sub(track[1].p,track[0].p)),d))
  let l=0,b=2000
  while(b-l>1){let j=(l+b)>>1;if(track[j].distance<d)l=j;else b=j}
  return mix(track[l].p,track[b].p,clamp((d-track[l].distance)/(track[b].distance-track[l].distance||1)))
 }
 function pose(t){
  if(!Number.isFinite(t))throw RangeError('time')
  const q=clamp(t/duration)*40,i=Math.min(1999,Math.floor(q*50))
  const d=track[i].distance+(track[i+1].distance-track[i].distance)*(q*50-i)
  const f=smooth((q-8)/5),length=1.5+((kind?35:14)-1.5)*f
  const points=[],frames=[],morph=[],contacts=new Set()
  const greet=smooth(q-18)*smooth(22-q),phase=t*freq+id
  for(let k=0;k<=64;k++){
   const u=k/64,a=d-u*length,p=at(a),frame=uprightFrame(unit(sub(at(a+.2),at(a-.2))))
   const wave=phase-u*(9+v)
   let b=add(p,add(mul(frame.side,(.09+amp*f)*Math.sin(wave)*(.2+u)),
    mul(frame.up,.22*f*Math.cos(wave)+greet*Math.cos(phase*2)*Math.exp(-9*u)*.55)))
   if(k)b=add(points[k-1],mul(unit(sub(b,points[k-1]),mul(frame.forward,-1)),length/64))
   const [px,,pz]=b,margin=.16+f*(kind?.85:.37)
   let floor=ground(px,pz,layout)+margin
   if(pondRadius(px,pz,layout)>=.97){floor=Math.max(floor,Y+margin);if(b[1]<Y+margin)contacts.add('rim')}
   const falls=layout.waterfall.points
   for(let j=1;j<falls.length;j++){
    const a=falls[j-1],c=falls[j]
    if(pz>=a.z&&pz<=c.z&&Math.abs(px-gate.x)<layout.scale.fallsWidth/2+margin){
     const surface=a.y+(c.y-a.y)*(pz-a.z)/(c.z-a.z)
     if(b[1]<surface+margin)contacts.add('falls')
     floor=Math.max(floor,surface+margin)
    }
   }
   if(b[1]<floor){contacts.add('clearance');b[1]=floor}
   points.push(b)
   morph.push(smooth((q-8-3*u)/2))
  }
  for(let k=0;k<=64;k++){
   const tangent=sub(points[Math.max(0,k-2)],points[Math.min(64,k+2)])
   frames.push(uprightFrame(unit(tangent),roll*.36*f*Math.sin(phase-k*.1)))
  }
  const m={kind,limb},gesture={env:greet,ph:phase,g:[0,0,0,0,0,0,0,0,.35]}
 const limbs=[],limbAnchors=[],whiskers=[],mane=[];let size=m.kind?1.8:1;for(let j of (m.kind?[13,37]:[8,34]))for(let sign of [-1,1]){let p=points[j],{forward,up,side}=frames[j],front=j<20,a=t*m.limb+j*.18+sign,scale=smooth((q-9-j/32)/2)*size,hip=add(p,add(mul(side,sign*.16*scale),mul(up,-.085*scale))),reach=front?.27:.32,knee=add(hip,add(mul(side,sign*.28*scale),add(mul(forward,((front?-.12:.18)+.09*Math.sin(a))*scale),mul(up,-.39*scale)))),angle=(front?-.45:-.65)+.20*Math.sin(a*.72)+.055*Math.sin(a*.36+j*.2)+gesture.g[8]*gesture.env*(front?1:.45)*Math.sin(gesture.ph+sign*.6),ankle=add(knee,add(mul(forward,Math.sin(angle)*.46*scale),mul(up,-Math.cos(angle)*.46*scale))),foot=add(ankle,add(mul(forward,(reach+.06*Math.sin(a))*scale),mul(up,-.06*scale)));limbs.push([hip,knee,ankle,foot]);limbAnchors.push(j);}
 let h=points[0],{forward,up,side}=frames[0];for(let sign of [-1,1]){let chain=[];for(let j=0;j<=10;j++){let u=j/10;chain.push(add(h,add(mul(forward,(.3+u*.5-u*u*1.9)*size*f),add(mul(side,sign*(.13+u*.5+.12*u*Math.sin(t*3-u*5))*size*f),mul(up,(.02+.18*u*Math.sin(t*2-u*5))*size*f)))));}whiskers.push(chain);}for(let i=0;i<16;i+=2){let p=points[i],a=frames[i];mane.push([p,add(p,add(mul(a.up,(.35+.12*Math.sin(t*3-i*.5))*size*f),mul(a.forward,-.45*size*f)))]);}
  const digits=limbs.map((chain,j)=>Array.from({length:3},(_,n)=>{
   const a=frames[limbAnchors[j]],p=chain[3],s=size*smooth((q-9-limbAnchors[j]/32)/2)
   const tip=add(p,add(mul(a.forward,.15*s),mul(a.side,(n-1)*.09*s)))
   return [p,tip,add(tip,mul(a.up,-s*(.07+.04*Math.sin(phase+n))))]
  }))
  const stageIndex=stages.findLastIndex((_,j)=>q>=times[j])
  const blend=smooth((q-times[stageIndex])/.65)
  const alpha=smooth((40-q)/1.6)
  return {points,frames,limbs,limbAnchors,digits,mane,whiskers,morph,length,f,alpha,
   horns:smooth((q-9)/2),maneScale:smooth((q-10)/2),tassel:mul(frames[64].side,smooth((q-11)/2)*Math.sin(phase)),
   stage:stages[stageIndex],contacts:[...contacts],clip:clips[stageIndex],previous:clips[Math.max(0,stageIndex-1)],blend,
   aura:{color,radius:size*(1+amp*.3*Math.sin(phase)),intensity:f*alpha,phase},
   ripple:smooth(q-25)*smooth(28-q),spray:smooth(q-28)*smooth(32-q)}
 }
 return {pose,duration,name,personality}
}

export function encounter(ids,options={}){
 const {eclipse=false}=options
 if(eclipse) ids=[12,13,...ids.filter(id=>id!==12&&id!==13)]
 if(!ids.length||ids.length>3||new Set(ids).size!==ids.length)throw RangeError('one to three unique guardians')
 const actors=ids.map((id,j)=>guardian(id,{...options,lane:ids.length===1?0:[-1,1,0][j]}))
 const duration=Math.max(...actors.map(a=>a.duration))
 return {actors,duration,sample(seconds){
  const coverage=eclipse?smooth((seconds-35)/25)*smooth((85-seconds)/25):0
  return {coverage,poses:actors.flatMap(a=>seconds>=0&&seconds<a.duration?[a.pose(seconds)]:[])}
 }}
}

// One mixer per GLB instance. Use a separate procedural layer for the spine.
export function clipDriver(mixer,animations){
 const actions=new Map(animations.map(c=>[c.name,mixer.clipAction(c)]))
 let playing=new Set()
 return (pose,dt)=>{
  const current=actions.get(pose.clip)??actions.get('glide')
  const prior=actions.get(pose.previous)??current
  const next=new Set([current,pose.blend<1?prior:null].filter(Boolean))
  for(const a of playing)if(!next.has(a))a.stop()
  for(const a of next){
   if(!playing.has(a))a.reset().play()
   a.setEffectiveWeight(next.size===1?1:a===current?pose.blend:1-pose.blend)
  }
  playing=next
  mixer.update(dt)
 }
}
