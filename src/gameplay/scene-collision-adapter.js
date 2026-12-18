/**
 * Renderer-neutral bridge for the gameplay controller.
 *
 * The scene owns the actual terrain/mesh collision implementation. This
 * adapter only translates its explicit sweep/raycast contract into the
 * controller's moveCapsule and cameraRig contracts; it creates no geometry,
 * materials, scene objects or browser dependencies.
 *
 * terrain.sweepCapsule({ position, displacement, radius, height }) must return
 * { position, grounded?, hitCeiling? }. A real scene adapter should sweep
 * against its terrain and solid colliders (not just sample a flat ground Y).
 *
 * camera.raycast({ origin, direction, maxDistance }) returns either a hit
 * distance or null. setOrbit(pose) is delegated to the renderer-owned rig.
 */
const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const vector = (value = {}) => ({
  x: finite(value.x), y: finite(value.y), z: finite(value.z)
});
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createTerrainCollisionAdapter(terrain) {
  if (!terrain || typeof terrain.sweepCapsule !== "function") {
    throw new TypeError("terrain.sweepCapsule is required; do not substitute flat-ground collision");
  }

  return Object.freeze({
    moveCapsule({ position, displacement, radius, height } = {}) {
      const start = vector(position);
      const delta = vector(displacement);
      const result = terrain.sweepCapsule({
        position: start,
        displacement: delta,
        radius: Math.max(0.01, finite(radius, 0.38)),
        height: Math.max(0.1, finite(height, 1.75))
      });
      if (!result || !result.position || ![result.position.x, result.position.y, result.position.z].every(Number.isFinite)) {
        throw new TypeError("terrain.sweepCapsule must return a finite world-space position");
      }
      return {
        position: vector(result.position),
        grounded: Boolean(result.grounded),
        hitCeiling: Boolean(result.hitCeiling)
      };
    }
  });
}

/**
 * Build the cameraRig shape consumed by createPlayerController.
 * The camera collision ray is cast from the player target toward the desired
 * orbit position. The returned distance is intentionally allowed below the
 * controller's preferred zoom minimum so walls and trunks cannot engulf it.
 */
export function createCollisionCameraRig({ camera, setOrbit } = {}) {
  if (!camera || typeof camera.raycast !== "function") {
    throw new TypeError("camera.raycast is required for collision-aware orbit");
  }
  if (typeof setOrbit !== "function") {
    throw new TypeError("setOrbit callback is required");
  }

  return Object.freeze({
    resolveDistance({ target, yaw, pitch, desiredDistance, minDistance = 2.2 } = {}) {
      const origin = vector(target);
      const distance = Math.max(0.1, finite(desiredDistance, 5));
      const horizontal = Math.cos(finite(pitch)) * distance;
      const direction = {
        x: Math.sin(finite(yaw)) * horizontal / distance,
        y: Math.sin(finite(pitch)),
        z: Math.cos(finite(yaw)) * horizontal / distance
      };
      const hit = camera.raycast({ origin, direction, maxDistance: distance });
      if (hit == null) return distance;
      const hitDistance = typeof hit === "number" ? hit : hit.distance;
      if (!Number.isFinite(hitDistance)) return distance;
      return clamp(hitDistance - 0.18, 0.1, distance);
    },
    setOrbit(pose) { setOrbit(pose); }
  });
}
