// Inject GLTFLoader, SkeletonUtils.clone and THREE.AnimationMixer.
// Pool owns loaded GLBs exclusively. Provide an animation-wide local sphere per model.
export function dragonPool({loader, clone, AnimationMixer, scene, catalog}) {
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

  function spawn(id, clip = 0) {
    const spec = catalog.get(id)
    if (!spec?.url || !spec.bounds || ![0,1,2].includes(clip)) throw new RangeError('Invalid dragon')
    if (slots.size >= 3) throw new RangeError('Three dragons already reserved')
    let entry = cache.get(spec.url)
    if (!entry) {
      entry = {refs:0, pending:loader.loadAsync(spec.url)}
      cache.set(spec.url, entry)
    }
    entry.refs++
    let root, mixer, sphere, elapsed = 0
    function remove() {
      if (!slots.delete(handle)) return
      if (mixer) {
        mixer.stopAllAction()
        mixer.uncacheRoot(root)
      }
      if (root) {
        root.removeFromParent()
        dispose(root, false)
      }
      root = mixer = sphere = null
      if (--entry.refs === 0) {
        cache.delete(spec.url)
        entry.pending.then(g => dispose(g.scene, true), () => {})
      }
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
      const level = distance >= 100 ? 2 : distance >= 45 ? 1 : 0
      // Only switch authored groups. Leave a single full-quality mesh intact.
      spec.selectLod?.(root, level)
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
      if (g.animations.length !== 3) throw new Error('Expected three clips per GLB')
      root = clone(g.scene)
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
    spawn,
    update(dtSeconds, cameraWorldPosition, frustum) {
      for (const h of slots) h.tick(dtSeconds, cameraWorldPosition, frustum)
    },
    clear() { for (const h of slots) h.remove() }
  }
}
