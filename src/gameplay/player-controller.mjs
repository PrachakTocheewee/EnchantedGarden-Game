/**
 * Engine-agnostic third-person movement and orbit-camera controller.
 * Rendering, terrain and character art remain owned by the game scene.
 * Collision adapter contract: moveCapsule(position, displacement, radius, height)
 * returns { position: {x,y,z}, grounded?: boolean, normal?: {x,y,z} }.
 */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const vec = (v) => ({ x: Number(v?.x) || 0, y: Number(v?.y) || 0, z: Number(v?.z) || 0 });
const length2 = (x, z) => Math.hypot(x, z);

export function createPlayerController(options = {}) {
  const config = {
    walkSpeed: options.walkSpeed ?? 3.2,
    runSpeed: options.runSpeed ?? 5.6,
    jumpSpeed: options.jumpSpeed ?? 5.2,
    gravity: options.gravity ?? 16,
    radius: options.radius ?? 0.35,
    height: options.height ?? 1.7,
    cameraSensitivity: options.cameraSensitivity ?? 0.004,
    minPitch: options.minPitch ?? -0.72,
    maxPitch: options.maxPitch ?? 0.95,
    minDistance: options.minDistance ?? 2.2,
    maxDistance: options.maxDistance ?? 8,
    ...options
  };
  const state = {
    position: vec(options.position ?? { x: 0, y: 0, z: 0 }),
    velocityY: 0, grounded: true, yaw: 0, pitch: 0.18,
    cameraDistance: clamp(options.cameraDistance ?? 5, config.minDistance, config.maxDistance),
    moving: false, running: false, jumping: false
  };
  const input = { forward: 0, right: 0, run: false, jump: false, lookX: 0, lookY: 0 };
  const collision = options.collision ?? null;\n  const groundY = Number.isFinite(options.groundY) ? options.groundY : state.position.y;

  function setInput(next = {}) {
    input.forward = clamp(Number(next.forward) || 0, -1, 1);
    input.right = clamp(Number(next.right) || 0, -1, 1);
    input.run = Boolean(next.run);
    input.jump = Boolean(next.jump);
    input.lookX = Number(next.lookX) || 0;
    input.lookY = Number(next.lookY) || 0;
  }
  function look(deltaX, deltaY) {
    state.yaw -= (Number(deltaX) || 0) * config.cameraSensitivity;
    state.pitch = clamp(state.pitch - (Number(deltaY) || 0) * config.cameraSensitivity, config.minPitch, config.maxPitch);
  }
  function zoom(delta) {
    state.cameraDistance = clamp(state.cameraDistance + (Number(delta) || 0), config.minDistance, config.maxDistance);
  }
  function jump() {
    if (!state.grounded) return false;
    state.velocityY = config.jumpSpeed;
    state.grounded = false;
    state.jumping = true;
    return true;
  }
  function reset(position = options.position ?? { x: 0, y: 0, z: 0 }) {
    state.position = vec(position);
    state.velocityY = 0; state.grounded = true; state.jumping = false;
    state.moving = false; state.running = false;
    state.yaw = 0; state.pitch = 0.18;
    state.cameraDistance = clamp(options.cameraDistance ?? 5, config.minDistance, config.maxDistance);
    setInput({});
    return snapshot();
  }
  function update(deltaSeconds) {
    const dt = clamp(Number(deltaSeconds) || 0, 0, 0.05);
    const forward = input.forward, right = input.right;
    const mag = length2(forward, right);
    const norm = mag > 1 ? 1 / mag : 1;
    const f = forward * norm, r = right * norm;
    const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
    const speed = input.run ? config.runSpeed : config.walkSpeed;
    const dx = (r * cos - f * sin) * speed * dt;
    const dz = (r * sin + f * cos) * speed * dt;
    if (input.jump) jump();
    state.velocityY -= config.gravity * dt;
    const displacement = { x: dx, y: state.velocityY * dt, z: dz };
    let result;
    if (collision && typeof collision.moveCapsule === "function") {
      result = collision.moveCapsule({ ...state.position }, displacement, config.radius, config.height);
    } else {
      const nextY = state.position.y + displacement.y;\n      const landed = nextY <= groundY;\n      result = { position: { x: state.position.x + dx, y: landed ? groundY : nextY, z: state.position.z + dz }, grounded: landed };
    }
    state.position = vec(result?.position);
    state.grounded = Boolean(result?.grounded);
    if (state.grounded && state.velocityY < 0) state.velocityY = 0;
    state.moving = Math.hypot(dx, dz) > 0.0001;
    state.running = state.moving && input.run;
    state.jumping = !state.grounded;
    return snapshot();
  }
  function cameraPose(targetHeight = 1.35) {
    const target = { x: state.position.x, y: state.position.y + targetHeight, z: state.position.z };
    const horizontal = Math.cos(state.pitch) * state.cameraDistance;
    return {
      target,
      position: {
        x: target.x + Math.sin(state.yaw) * horizontal,
        y: target.y + Math.sin(state.pitch) * state.cameraDistance,
        z: target.z + Math.cos(state.yaw) * horizontal
      },
      yaw: state.yaw, pitch: state.pitch, distance: state.cameraDistance
    };
  }
  function snapshot() {
    return { ...state, position: { ...state.position }, camera: cameraPose() };
  }
  return { setInput, look, zoom, jump, reset, update, cameraPose, snapshot };
}

/** Translate browser keyboard state and touch joystick values into controller input. */
export function readGameplayInput({ keys = new Set(), joystick = { x: 0, y: 0 }, runButton = false, jumpButton = false } = {}) {
  const pressed = (...codes) => codes.some(code => keys.has(code));
  return {
    forward: (pressed("KeyW", "ArrowUp") ? 1 : 0) - (pressed("KeyS", "ArrowDown") ? 1 : 0) - (Number(joystick.y) || 0),
    right: (pressed("KeyD", "ArrowRight") ? 1 : 0) - (pressed("KeyA", "ArrowLeft") ? 1 : 0) + (Number(joystick.x) || 0),
    run: pressed("ShiftLeft", "ShiftRight") || Boolean(runButton),
    jump: pressed("Space") || Boolean(jumpButton)
  };
}

/** Fullscreen is deliberately host-injected so gameplay has no renderer/UI dependency. */
export async function toggleGameplayFullscreen(target, documentRef = globalThis.document) {
  if (!target || !documentRef) return false;
  if (documentRef.fullscreenElement) {
    await documentRef.exitFullscreen?.();
    return !documentRef.fullscreenElement;
  }
  if (typeof target.requestFullscreen !== "function") return false;
  await target.requestFullscreen();
  return Boolean(documentRef.fullscreenElement);
}
