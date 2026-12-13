import {dragonPool,lodBlend,lodGroups,effectResolution,rigidBatch,ringAnimator} from '../3d-lab/dragon-pool.mjs'
const check = ok => { if (!ok) throw Error('pool assertion') }
let loads=0, freed=0, updates=0, detached=0
const resource = {dispose(){freed++}}
const material = {...resource,map:{...resource,isTexture:true}}
const bounds = {clone(){return this},copy(){return this},applyMatrix4(){}}
const catalog = new Map(Array.from({length:14},(_,id)=>[id,{url:id+'.glb',bounds}]))
const pool = dragonPool({
  catalog, scene:{add(){}},
  loader:{async loadAsync(){
    loads++
    return {animations:[1,2,3],scene:{traverse(fn){fn({geometry:resource,material});fn({material})}}}
  }},
  clone:()=>({traverse(){},updateWorldMatrix(){},removeFromParent(){detached++}}),
  AnimationMixer:class {
    stopAllAction(){} uncacheRoot(){}
    clipAction(){return this} reset(){return this} play(){}
    update(dt){check(dt===0.5);updates++}
  }
})
const a=pool.spawn(0), b=pool.spawn(0,1), c=pool.spawn(0,2)
let blocked=false
try {pool.spawn(1)} catch(e){blocked=e instanceof RangeError}
check(blocked)
c.remove()
check(await a.ready && await b.ready && !(await c.ready))
check(loads===1 && a.root!==b.root)
const camera={distanceTo:()=>10}
pool.update(.25,camera,{intersectsSphere:()=>false})
check(!updates)
pool.update(.25,camera,{intersectsSphere:()=>true})
check(updates===2)
a.remove()
await Promise.resolve()
check(!freed)
pool.clear()
await Promise.resolve()
check(freed===3 && detached===2)
for (const id of catalog.keys()) {
  const h=pool.spawn(id)
  check(await h.ready)
  h.play(2)
  h.remove()
}
await Promise.resolve()
check(loads===15 && freed===45)

catalog.get(1).reset = ()=>{}
const pin=pool.preload(1)
await pin.ready
const first=pool.spawn(1)
await first.ready
const reused=first.root
first.remove()
const second=pool.spawn(1)
await second.ready
check(second.root===reused && loads===16)
pool.clear()
await Promise.resolve()
check(freed===48)
const weights=new Map(), groups=[{},{},{}]
const blend=lodGroups(groups,(g,w)=>weights.set(g,w))
let level=0
for (const d of [0,40,45,50,90,100,110,150,100,45,0]) {
  for (let frame=0;frame<30;frame++) {
    const next=lodBlend(level,d,1/60)
    check(Math.abs(next-level)<.084)
    blend(null,next)
    check(Math.abs(groups.reduce((sum,g)=>sum+(g.visible?weights.get(g):0),0)-1)<1e-8)
    level=next
  }
  if (d===45) check(level===.5)
  if (d===100) check(level===1.5)
  if (d===0) check(level===0)
  if (d>=110) check(level===2)
}
let scale=1
const sample=effectResolution(s=>scale=s,16)
for(let i=0;i<90;i++) sample(24)
check(scale===.95)
for(let i=0;i<90;i++) sample(10)
check(scale===1)
let refused=false
try {rigidBatch(null,{isSkinnedMesh:true},[{}])} catch(e){refused=e.message==='Rigid transforms required'}
check(refused)

const attr={count:3,array:[],setXYZ(j,...v){this.array[j]=v}}
let evaluations=0
const animate=ringAnimator([.43,1,2,.43,2,3,-.44,1,1],attr,
  (x,y,z)=>{evaluations++;return [x,y+1,z+2]},()=>1)
animate({stretch:1},0,0)
check(evaluations===2 && attr.array[1][2]===6 && Math.abs(attr.array[2][1]-1.58)<1e-9)
let attempts=0
const queue=dragonPool({catalog,loader:{async loadAsync(){
  if (++attempts===1) throw Error('offline')
  return {animations:[],scene:{traverse(){}}}
}}})
const fail=queue.spawn(0), invalid=queue.spawn(1), canceled=queue.spawn(2)
canceled.remove()
const outcomes=await Promise.allSettled([fail.ready,invalid.ready,canceled.ready])
check(attempts===2 && outcomes[0].reason.message==='offline' && outcomes[1].reason.message.includes('A/B/C') && outcomes[2].value===false)
