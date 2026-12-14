import {guardian,profiles,encounter,clipDriver} from './motion.mjs'
import {terrainHeight,pondRadius,valley} from '../../3d-lab/valley-600-layout.mjs'
function check(ok,label){if(!ok)throw Error(label)}
check(new Set(profiles.map(p=>p[1])).size===14,'auras')
let count=0
for(let id=0;id<14;id++){
 const variants=new Set()
 for(const variant of 'ABC'){
  const actor=guardian(id,{variant})
  check(actor.duration===(id<12?40:60),'duration')
  const seen=new Set()
  variants.add(actor.pose(actor.duration*.3).points[0].join())
  let previous
  for(let n=0;n<=160;n++){
   const p=actor.pose(n*actor.duration/160)
   seen.add(p.stage)
   check(p.points.length===65&&p.digits.length===4&&p.whiskers.length===2,'rig')
   check(p.morph.every((a,i)=>!i||a<=p.morph[i-1]),'head first')
   if(previous)check(p.morph.every((a,i)=>a>=previous[i]&&a-previous[i]<.2),'continuous')
   previous=p.morph
   p.points.forEach(([x,y,z],i)=>{
    check(Number.isFinite(x+y+z)&&y>=terrainHeight(x,z),'terrain')
    if(pondRadius(x,z)>=.97)check(y>=valley.pond.level,'shore')
    const path=valley.waterfall.points
    for(let j=1;j<path.length;j++){
     const a=path[j-1],b=path[j]
     if(Math.abs(x)<24&&z>=a.z&&z<=b.z)check(y>=a.y+(b.y-a.y)*(z-a.z)/(b.z-a.z),'cascade')
    }
    check(p.frames[i].up[1]>=-1e-7,'upright')
    if(i)check(Math.abs(Math.hypot(...p.points[i].map((v,k)=>v-p.points[i-1][k]))-p.length/64)<.002,'stretch '+[id,variant,n,i])
   })
   count++
  }
  check(seen.size===12&&actor.pose(actor.duration).alpha===0,'stages')
 }
 check(variants.size===3,'variants')
}
const event=encounter([3],{eclipse:true})
check(event.duration===120&&event.sample(60).coverage===1&&event.sample(60).poses.length===3&&!event.sample(120).poses.length,'eclipse')
check(encounter([12,13]).sample(2).poses.length===2,'pair')
const weights={}
const drive=clipDriver({clipAction:({name})=>({reset(){return this},play(){},stop(){weights[name]=0},setEffectiveWeight(w){weights[name]=w}}),update(){}},[{name:'glide'},{name:'greet'}])
drive(guardian(0).pose(19.325),.016)
check(Math.abs(weights.greet-.5)<1e-6&&Math.abs(weights.glide-.5)<1e-6,'crossfade')
console.log(count,'poses passed')
