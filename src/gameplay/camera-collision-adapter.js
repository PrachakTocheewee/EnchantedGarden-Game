/**
 * Renderer bridge for a third-person camera.
 *
 * The renderer owns the actual scene query and camera transform. Supply a
 * sphere-cast callback against terrain, trunks, cliffs, gates and structures;
 * the gameplay controller remains renderer- and asset-independent.
 *
 * sphereCast contract:
 *   ({ origin, direction, distance, radius }) ->
 *     null | { distance: number } // distance measured from origin
 */
export function createCameraCollisionRig({
  sphereCast,
  setCameraOrbit,
  radius = 0.22,
  safetyMargin = 0.12
} = {}) {
  if (typeof sphereCast !== "function") {
    throw new TypeError("sphereCast callback is required");
  }
  if (typeof setCameraOrbit !== "function") {
    throw new TypeError("setCameraOrbit callback is required");
  }

  const finitePositive = (value, fallback) =>
    Number.isFinite(value) && value > 0 ? value : fallback;

  function resolveDistance({
    target,
    yaw,
    pitch,
    desiredDistance,
    minDistance = 0.1,
    maxDistance = desiredDistance
  }) {
    const distance = Math.min(
      finitePositive(desiredDistance, 5),
      finitePositive(maxDistance, desiredDistance)
    );
    const horizontal = Math.cos(pitch);
    const direction = {
      x: Math.sin(yaw) * horizontal,
      y: Math.sin(pitch),
      z: Math.cos(yaw) * horizontal
    };
    const hit = sphereCast({
      origin: { ...target },
      direction,
      distance,
      radius: finitePositive(radius, 0.22)
    });
    if (!hit || !Number.isFinite(hit.distance)) return distance;

    // Keep the camera just in front of the first obstruction. The controller
    // applies its own obstruction-safe minimum and preserves desired zoom.
    return Math.max(
      0.05,
      Math.min(distance, hit.distance - finitePositive(safetyMargin, 0.12))
    );
  }

  return Object.freeze({
    resolveDistance,
    setOrbit(pose) {
      setCameraOrbit({ ...pose, target: { ...pose.target } });
    }
  });
}
