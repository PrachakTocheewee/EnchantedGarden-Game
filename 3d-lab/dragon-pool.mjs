// Inject GLTFLoader, SkeletonUtils.clone and THREE.AnimationMixer.
// Pool owns loaded GLBs exclusively. Provide an animation-wide local sphere per model.
export function dragonPool({loader, clone, AnimationMixer, scene, catalog, now = () => Date.now()}) {
  const cache = new Map(), slots = new Set()
  function dispose(root, shared) {
    const resources = new Set(), images = new Set()
    root.traverse(node => {
      if (node.skeleton) resources.add(node.skeleton)
      if (!shared) return
      if (node.geometry) resources.add(node.geometry)
      for (const m of [node.material].flat()) {
        if (!m) continue
        resources.add(m)
        for (const t of Object.values(m)) if (t?.isTexture) {
          resources.add(t)
          if (t.image?.close) images.add(t.image)
        }
      }
    })
    for (const r of resources) r.dispose()
    for (const i of images) i.close()
  }

  let tail = Promise.resolve()
  const pins = new Set()
  function acquire(url) {
    let e = cache.get(url)
    if (!e) {
      e = {refs:0, idle:[]}
      cache.set(url,e)
      e.pending = tail.then(async () => {
        if (!e.refs) return null
        const start = now()
        const g = await loader.loadAsync(url)
        e.loadMs = now()-start
        if (g.animations.length !== 3) {
          dispose(g.scene,true)
          throw Error('Expected A/B/C clips')
        }
        return g
      })
      tail = e.pending.then(()=>{},()=>{})
    }
    e.refs++
    return e
  }
  function release(url,e) {
    if (--e.refs) return
    cache.delete(url)
    for (const obj of e.idle) dispose(obj,false)
    e.idle.length = 0
    e.pending.then(g => { if (g) dispose(g.scene,true) },()=>{})
  }
  // Pin until the event ends. No eager loading of the entire roster.
  function preload(id) {
    const url = catalog.get(id)?.url
    if (!url || pins.size >= 3) throw RangeError('Invalid preload')
    const e = acquire(url)
    function remove() { if (pins.delete(remove)) release(url,e) }
    pins.add(remove)
    return {remove,ready:e.pending.then(()=>e.loadMs).catch(err=>{remove();throw err})}
  }
  function spawn(id, clip = 0) {
    const spec = catalog.get(id)
    if (!spec?.url || !spec.bounds || ![0,1,2].includes(clip)) throw new RangeError('Invalid dragon')
    if (slots.size >= 3) throw new RangeError('Three dragons already reserved')
    let entry = acquire(spec.url)
    let detail = 0
    let root, mixer, sphere, elapsed = 0
    function remove() {
      if (!slots.delete(handle)) return
      if (mixer) {
        mixer.stopAllAction()
        mixer.uncacheRoot(root)
      }
      if (root) {
        root.removeFromParent()
        if (entry.refs > 1 && spec.reset && entry.idle.length < 3) entry.idle.push(root)
        else dispose(root,false)
      }
      root = mixer = sphere = null
      release(spec.url,entry)
      entry = null
    }
    function tick(dt, camera, frustum) {
      if (!root) return
      elapsed += dt
      root.updateWorldMatrix(true,false)
      sphere.copy(spec.bounds).applyMatrix4(root.matrixWorld)
      root.visible = frustum.intersectsSphere(sphere)
      if (!root.visible) return
      const distance = camera.distanceTo(sphere.center)
      if (spec.blend) {
        detail = lodBlend(detail,distance,dt)
        spec.blend(root,detail)
      }
      mixer.update(elapsed)
      elapsed = 0
    }
    function play(index) {
      if (!mixer || ![0,1,2].includes(index)) throw new RangeError('Invalid clip or inactive dragon')
      mixer.stopAllAction()
      elapsed = 0
      mixer.clipAction(root.animations[index]).reset().play()
    }
    const handle = {remove, tick, play, get root(){return root}}
    slots.add(handle)
    handle.ready = entry.pending.then(g => {
      if (!slots.has(handle)) return false
      if (!g) return false
      root = entry.idle.pop() ?? clone(g.scene)
      spec.reset?.(root)
      root.visible = true
      root.animations = g.animations
      sphere = spec.bounds.clone()
      root.traverse(n => { if (n.isSkinnedMesh) n.frustumCulled = false })
      mixer = new AnimationMixer(root)
      play(clip)
      scene.add(root)
      return true
    }).catch(error => { remove(); throw error })
    return handle
  }
  return {
    spawn, preload,
    update(dtSeconds, cameraWorldPosition, frustum) {
      for (const h of slots) h.tick(dtSeconds, cameraWorldPosition, frustum)
    },
    clear() { for (const h of slots) h.remove(); for (const unpin of pins) unpin() }
  }
}

// Authored groups target 24k/12k/6k triangles. Renderer supplies complementary
// screen-door coverage via per-object uniforms, never shared material opacity.
export function lodBlend(previous,distance,seconds) {
  const ramp = x => Math.min(1,Math.max(0,x))
  const target = ramp((distance-40)/10)+ramp((distance-90)/20)
  const step = Math.min(.2,seconds*5)
  return previous + Math.max(-step,Math.min(step,target-previous))
}

export function lodGroups(groups,coverage) {
  if (groups.length !== 3 || groups.some(g=>!g)) throw Error('Incomplete LOD set')
  return (_,level) => groups.forEach((g,i)=>{
    const weight = Math.max(0,1-Math.abs(level-i))
    g.visible = weight>0
    if (g.visible) coverage(g,weight,i===Math.ceil(level) && level!==i)
  })
}

// Only rigid repeated decorations. Caller owns geometry/material and disposes batch.
export function rigidBatch(InstancedMesh,mesh,matrices) {
  if (mesh.isSkinnedMesh || mesh.morphTargetInfluences || !matrices.length)
    throw TypeError('Rigid transforms required')
  const batch = new InstancedMesh(mesh.geometry,mesh.material,matrices.length)
  matrices.forEach((m,i)=>batch.setMatrixAt(i,m))
  batch.instanceMatrix.needsUpdate = true
  batch.computeBoundingSphere()
  return batch
}

// Opt-in for an isolated effects pass only. Supply measured GPU milliseconds.
export function effectResolution(resize,budgetMs) {
  let scale=1, count=0, total=0
  return gpuMs=>{
    if (!Number.isFinite(gpuMs) || gpuMs<=0) return
    total+=gpuMs
    if (++count<90) return
    const avg=total/count
    count=total=0
    const next=Math.max(.85,Math.min(1,scale+(avg>budgetMs*1.15?-.05:avg<budgetMs*.75 ? .05 : 0)))
    if (next!==scale) resize(scale=next)
  }
}

// Replacement for the position loop only in realistic-water.js buildKoiSchool.
// Pass existing dragonVertex and koiSwimSway. Keep normal updates and topology.
export function ringAnimator(rest,attr,dragonVertex,koiSwimSway) {
  if (rest.length !== attr.count*3 || rest === attr.array) throw Error('Expected separate rest positions')
  const rings=[]
  for (let start=0,end;start<attr.count;start=end) {
    const x=rest[start*3]
    end=start+1
    while(end<attr.count && rest[end*3]===x) end++
    rings.push({start,end,x,a:1-Math.min(1,Math.max(0,(x+.44)/.87))})
  }
  return function update(pose,time,phase) {
    for (let r=0;r<rings.length;r++) {
      const {x,start,end,a}=rings[r]
      const sway=koiSwimSway(x,time,phase)
      if (!pose) {
        for(let j=start;j<end;j++) attr.setXYZ(j,x,rest[j*3+1],rest[j*3+2]+sway)
        continue
      }
      // Current procedural morph is affine in y and z for fixed x.
      const center=dragonVertex(x,0,0,pose,time)
      const taper=1-.42*pose.stretch*a
      for(let j=start;j<end;j++) {
        attr.setXYZ(j,center[0],rest[j*3+1]*taper+center[1],(rest[j*3+2]+sway)*taper+center[2])
      }
    }
    attr.needsUpdate=true
  }
}
