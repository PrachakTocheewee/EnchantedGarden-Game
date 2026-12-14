import {dragonPool} from '../3d-lab/dragon-pool.mjs'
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
