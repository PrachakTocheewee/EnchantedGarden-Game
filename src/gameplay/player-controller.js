/**
 * Engine-agnostic third-person controller core.
 *
 * Rendering adapter contract:
 * - world.moveCapsule({ position, displacement, radius, height }) returns
 *   { position: {x,y,z}, grounded, hitCeiling? }.
 * - cameraRig.setOrbit({ yaw, pitch, distance, target }) is optional.
 * No scene objects, character meshes, art assets, or renderer globals are owned here.
 */

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = (value, fallback = 0) => Number.isFinite(value) ? value : fallback;
const vector = (value = {}) => ({
  x: finite(value.x), y: finite(value.y), z: finite(value.z)
});

export const DEFAULT_PLAYER_CONFIG = Object.freeze({
  walkSpeed: 4.2,
  sprintSpeed: 7.2,
  jumpSpeed: 6.2,
  gravity: 18,
  radius: 0.38,
  height: 1.75,
  cameraDistance: 5.5,
  cameraMinDistance: 2.2,
  cameraMaxDistance: 9,
  cameraPitchMin: -0.72,
  cameraPitchMax: 0.58,
  maxCollisionStep: 0.25
});

export function createPlayerController({
  world,
  cameraRig,
  initialPosition = { x: 0, y: 0, z: 0 },
  config = {}
} = {}) {
  if (!world || typeof world.moveCapsule !== "function") {
    throw new TypeError("world.moveCapsule collision adapter is required");
  }
  const settings = { ...DEFAULT_PLAYER_CONFIG, ...config };
  const state = {
    position: vector(initialPosition),
    velocityY: 0,
    grounded: false,
    yaw: 0,
    pitch: -0.12,
    distance: settings.cameraDistance,
    facingYaw: 0
  };

  function update(input = {}, deltaSeconds = 1 / 60) {
    const dt = clamp(finite(deltaSeconds), 0, 1 / 15);
    const forward = clamp(finite(input.forward), -1, 1);
    const strafe = clamp(finite(input.strafe), -1, 1);
    const magnitude = Math.hypot(forward, strafe);
    const normalizer = magnitude > 1 ? 1 / magnitude : 1;
    const f = forward * normalizer;
    const s = strafe * normalizer;
    const speed = input.sprint ? settings.sprintSpeed : settings.walkSpeed;

    // Camera-relative planar movement; yaw is unbounded to avoid wrap jumps.
    const sin = Math.sin(state.yaw);
    const cos = Math.cos(state.yaw);
    const dx = (s * cos + f * sin) * speed * dt;
    const dz = (s * sin - f * cos) * speed * dt;

    if (input.jumpPressed && state.grounded) {
      state.velocityY = settings.jumpSpeed;
      state.grounded = false;
    }
    state.velocityY -= settings.gravity * dt;

    // Subdivide fast movement so thin terrain edges and low obstacles are less
    // likely to be crossed in one collision query (capsule adapter remains authoritative).
    const displacement = { x: dx, y: state.velocityY * dt, z: dz };
    const maxStep = Math.max(0.05, finite(settings.maxCollisionStep, 0.25));
    const distance = Math.hypot(displacement.x, displacement.y, displacement.z);
    const steps = Math.max(1, Math.ceil(distance / maxStep));
    const step = {
      x: displacement.x / steps,
      y: displacement.y / steps,
      z: displacement.z / steps
    };
    let grounded = false;
    for (let index = 0; index < steps; index += 1) {
      const result = world.moveCapsule({
        position: { ...state.position },
        displacement: { ...step },
        radius: settings.radius,
        height: settings.height
      });
      if (!result || !result.position) throw new TypeError("moveCapsule must return a position");
      state.position = vector(result.position);
      grounded = Boolean(result.grounded);
      if (grounded && state.velocityY < 0) state.velocityY = 0;
      if (result.hitCeiling && state.velocityY > 0) state.velocityY = 0;
      // Ground contact resolves vertical motion, not the remaining horizontal
      // sweep. Continue the remaining substeps so walking on terrain does not
      // stop after the first collision slice.
      if (result.hitCeiling) break;
    }
    state.grounded = grounded;

    if (magnitude > 0.001) state.facingYaw = Math.atan2(dx, -dz);
    syncCameraRig();
    return getState();
  }

  function orbit(deltaX, deltaY, sensitivity = 0.004) {
    state.yaw += finite(deltaX) * sensitivity;
    state.pitch = clamp(
      state.pitch + finite(deltaY) * sensitivity,
      settings.cameraPitchMin,
      settings.cameraPitchMax
    );
    // Apply input immediately; do not wait for the next movement tick to
    // update the renderer-owned camera after a mouse/touch gesture.
    syncCameraRig();
    return getState();
  }

  function zoom(delta) {
    state.distance = clamp(
      state.distance + finite(delta),
      settings.cameraMinDistance,
      settings.cameraMaxDistance
    );
    // Keep zoom responsive even when the player is stationary.
    syncCameraRig();
    return getState();
  }

  function reset(position = initialPosition) {
    state.position = vector(position);
    state.velocityY = 0;
    state.grounded = false;
    state.yaw = 0;
    state.pitch = -0.12;
    state.distance = settings.cameraDistance;
    state.facingYaw = 0;
    // Reset is an immediate user action: synchronize the renderer camera now,
    // rather than waiting for the next animation-loop tick.
    syncCameraRig();
    return getState();
  }

  function syncCameraRig() {
    if (!cameraRig?.setOrbit) return;
    const target = {
      x: state.position.x,
      y: state.position.y + settings.height * 0.82,
      z: state.position.z
    };
    // Renderer adapter may raycast/spherecast against trunks, cliffs, gates
    // and pond banks. Keep the desired zoom in controller state.
    const safeDistance = cameraRig.resolveDistance?.({
      target,
      yaw: state.yaw,
      pitch: state.pitch,
      desiredDistance: state.distance,
      minDistance: settings.cameraMinDistance,
      maxDistance: settings.cameraMaxDistance
    });
    // Obstruction safety takes precedence over the user's preferred zoom
    // minimum. A wall/tree closer than cameraMinDistance must still pull the
    // camera forward rather than leave it embedded in geometry.
    const collisionMinDistance = Math.min(
      settings.cameraMinDistance,
      Math.max(0.1, finite(settings.cameraCollisionMinDistance, 0.15))
    );
    const distance = Number.isFinite(safeDistance)
      ? clamp(safeDistance, collisionMinDistance, state.distance)
      : state.distance;
    cameraRig.setOrbit({
      yaw: state.yaw,
      pitch: state.pitch,
      distance,
      target
    });
  }

  function getState() {
    return {
      position: { ...state.position },
      velocityY: state.velocityY,
      grounded: state.grounded,
      yaw: state.yaw,
      pitch: state.pitch,
      distance: state.distance,
      facingYaw: state.facingYaw
    };
  }

  return Object.freeze({ update, orbit, zoom, reset, getState });
}

/** Normalize device-independent input into the controller's snapshot shape. */
export function createInputState() {
  const keys = new Set();
  const touch = { forward: 0, strafe: 0, sprint: false, jumpPressed: false };
  let jumpQueued = false;
  let touchJumpHeld = false;

  const keyMap = new Map([
    ["KeyW", ["forward", 1]], ["ArrowUp", ["forward", 1]],
    ["KeyS", ["forward", -1]], ["ArrowDown", ["forward", -1]],
    ["KeyD", ["strafe", 1]], ["ArrowRight", ["strafe", 1]],
    ["KeyA", ["strafe", -1]], ["ArrowLeft", ["strafe", -1]]
  ]);

  function keyDown(code) {
    const wasDown = keys.has(code);
    keys.add(code);
    if (code === "Space" && !wasDown) jumpQueued = true;
  }
  function keyUp(code) { keys.delete(code); }
  function setTouch(next = {}) {
    touch.forward = clamp(finite(next.forward), -1, 1);
    touch.strafe = clamp(finite(next.strafe), -1, 1);
    touch.sprint = Boolean(next.sprint);
    const jumpHeld = Boolean(next.jumpPressed);
    if (jumpHeld && !touchJumpHeld) jumpQueued = true;
    touchJumpHeld = jumpHeld;
  }
  function snapshot() {
    let forward = touch.forward, strafe = touch.strafe;
    for (const code of keys) {
      const mapped = keyMap.get(code);
      if (mapped) {
        if (mapped[0] === "forward") forward += mapped[1];
        else strafe += mapped[1];
      }
    }
    const result = {
      forward: clamp(forward, -1, 1),
      strafe: clamp(strafe, -1, 1),
      sprint: touch.sprint || keys.has("ShiftLeft") || keys.has("ShiftRight"),
      jumpPressed: jumpQueued
    };
    jumpQueued = false;
    return result;
  }
  function clear() { keys.clear(); touch.forward = 0; touch.strafe = 0; touch.sprint = false; touchJumpHeld = false; jumpQueued = false; }
  return Object.freeze({ keyDown, keyUp, setTouch, snapshot, clear });
}

/** Host supplies browser-specific actions; keeps the core testable and SSR-safe. */
export function createGameplayActions({ requestFullscreen, exitFullscreen, resetPlayer } = {}) {
  return Object.freeze({
    async toggleFullscreen(isFullscreen) {
      const action = isFullscreen ? exitFullscreen : requestFullscreen;
      if (typeof action !== "function") return false;
      await action();
      return true;
    },
    reset() {
      if (typeof resetPlayer !== "function") return false;
      resetPlayer();
      return true;
    }
  });
}
