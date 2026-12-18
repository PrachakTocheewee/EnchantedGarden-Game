import test from "node:test";
import assert from "node:assert/strict";
import { createInputState, createPlayerController, createGameplayActions } from "../../src/gameplay/player-controller.js";

function makeWorld() {
  const calls = [];
  return {
    calls,
    moveCapsule({ position, displacement }) {
      calls.push({ position, displacement });
      const y = Math.max(0, position.y + displacement.y);
      return { position: { x: position.x + displacement.x, y, z: position.z + displacement.z }, grounded: y === 0 };
    }
  };
}

test("controller moves relative to camera yaw and clamps a large frame delta", () => {
  const world = makeWorld();
  const player = createPlayerController({ world });
  player.orbit( Math.PI / 2 / 0.004, 0, 0.004);
  player.update({ forward: 1 }, 1);
  const call = world.calls.at(-1);
  assert.ok(Math.abs(call.displacement.x - 0.48) < 1e-8);
  assert.ok(Math.abs(call.displacement.z) < 1e-8);
});

test("sprint is faster than walk and diagonal input is normalized", () => {
  const world = makeWorld();
  const player = createPlayerController({ world });
  player.update({ forward: 1, strafe: 1 }, 1 / 60);
  const walk = Math.hypot(world.calls.at(-1).displacement.x, world.calls.at(-1).displacement.z);
  player.update({ forward: 1, strafe: 1, sprint: true }, 1 / 60);
  const sprint = Math.hypot(world.calls.at(-1).displacement.x, world.calls.at(-1).displacement.z);
  assert.ok(sprint > walk);
  assert.ok(walk < 4.2 / 60);
});

test("jump only starts while grounded and ceiling collision stops ascent", () => {
  const world = makeWorld();
  const player = createPlayerController({ world });
  player.update({}, 1 / 60); // establish grounded state from collision adapter
  world.moveCapsule = ({ position, displacement }) => ({
    position: { x: position.x, y: position.y + displacement.y, z: position.z },
    grounded: false,
    hitCeiling: true
  });
  player.update({ jumpPressed: true }, 1 / 60);
  assert.equal(player.getState().velocityY, 0);
});

test("orbit is continuous through a full turn; zoom is bounded; reset restores defaults", () => {
  const player = createPlayerController({ world: makeWorld() });
  player.orbit(2 * Math.PI / 0.004, 10000);
  assert.ok(player.getState().yaw > 6);
  assert.equal(player.getState().pitch, 0.58);
  player.zoom(-100);
  assert.equal(player.getState().distance, 2.2);
  player.reset({ x: 3, y: 0, z: 4 });
  assert.deepEqual(player.getState().position, { x: 3, y: 0, z: 4 });
  assert.equal(player.getState().yaw, 0);
});

test("keyboard and touch inputs combine and jump is edge-triggered", () => {
  const input = createInputState();
  input.keyDown("KeyW");
  input.keyDown("Space");
  input.setTouch({ strafe: 0.5, sprint: true });
  const first = input.snapshot();
  assert.equal(first.forward, 1);
  assert.equal(first.strafe, 0.5);
  assert.equal(first.sprint, true);
  assert.equal(first.jumpPressed, true);
  assert.equal(input.snapshot().jumpPressed, false);
  input.clear();
  assert.equal(input.snapshot().forward, 0);
});

test("fullscreen and reset delegate to host without browser globals", async () => {
  let entered = 0, reset = 0;
  const actions = createGameplayActions({
    requestFullscreen: async () => { entered += 1; },
    resetPlayer: () => { reset += 1; }
  });
  assert.equal(await actions.toggleFullscreen(false), true);
  assert.equal(actions.reset(), true);
  assert.equal(entered, 1);
  assert.equal(reset, 1);
});

test("camera collision adapter shortens orbit distance without changing desired zoom", () => {
  let orbit;
  const cameraRig = {
    resolveDistance: ({ desiredDistance }) => desiredDistance - 1.5,
    setOrbit: (value) => { orbit = value; }
  };
  const player = createPlayerController({ world: makeWorld(), cameraRig });
  player.update({}, 1 / 60);
  assert.equal(orbit.distance, 4);
  assert.equal(player.getState().distance, 5.5);
});


test("fast movement is split into bounded collision queries to reduce tunnelling", () => {
  const calls = [];
  const world = {
    moveCapsule({ position, displacement }) {
      calls.push(displacement);
      return {
        position: {
          x: position.x + displacement.x,
          y: Math.max(0, position.y + displacement.y),
          z: position.z + displacement.z
        },
        grounded: position.y + displacement.y <= 0
      };
    }
  };
  const player = createPlayerController({ world, config: { maxCollisionStep: 0.2 } });
  player.update({ forward: 1, sprint: true }, 1);
  assert.ok(calls.length > 1);
  for (const step of calls) {
    assert.ok(Math.hypot(step.x, step.y, step.z) <= 0.2000001);
  }
});


test("ground contact does not truncate remaining horizontal collision substeps", () => {
  const calls = [];
  const world = {
    moveCapsule({ position, displacement }) {
      calls.push(displacement);
      return {
        position: {
          x: position.x + displacement.x,
          y: Math.max(0, position.y + displacement.y),
          z: position.z + displacement.z
        },
        grounded: true
      };
    }
  };
  const player = createPlayerController({ world, config: { maxCollisionStep: 0.1 } });
  player.update({ forward: 1, sprint: true }, 1 / 15);
  const state = player.getState();
  assert.ok(calls.length > 1);
  assert.ok(state.position.z < -0.4, `expected full forward sweep, got z=${state.position.z}`);
  assert.equal(state.grounded, true);
});


test("keyboard jump auto-repeat is ignored until Space is released", () => {
  const input = createInputState();
  input.keyDown("Space");
  assert.equal(input.snapshot().jumpPressed, true);
  input.keyDown("Space"); // browser key-repeat while held
  assert.equal(input.snapshot().jumpPressed, false);
  input.keyUp("Space");
  input.keyDown("Space");
  assert.equal(input.snapshot().jumpPressed, true);
});

test("touch jump is edge-triggered across held frames and can be pressed again", () => {
  const input = createInputState();
  input.setTouch({ jumpPressed: true });
  assert.equal(input.snapshot().jumpPressed, true);
  input.setTouch({ jumpPressed: true });
  assert.equal(input.snapshot().jumpPressed, false);
  input.setTouch({ jumpPressed: false });
  input.setTouch({ jumpPressed: true });
  assert.equal(input.snapshot().jumpPressed, true);
});


test("reset immediately synchronizes the renderer camera without waiting for another tick", () => {
  const calls = [];
  const cameraRig = {
    setOrbit: (pose) => calls.push(pose),
    resolveDistance: ({ desiredDistance }) => desiredDistance - 1
  };
  const player = createPlayerController({
    world: makeWorld(),
    cameraRig,
    initialPosition: { x: 1, y: 0, z: 2 }
  });
  player.orbit(250, 40);
  player.reset({ x: 8, y: 0, z: 9 });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].target, { x: 8, y: 1.435, z: 9 });
  assert.equal(calls[0].yaw, 0);
  assert.equal(calls[0].pitch, -0.12);
  assert.equal(calls[0].distance, 4.5);
  assert.equal(player.getState().distance, 5.5);
});


test("orbit and zoom update the renderer camera immediately without a movement tick", () => {
  const poses = [];
  const world = makeWorld();
  const cameraRig = {
    setOrbit: pose => poses.push(pose),
    resolveDistance: ({ desiredDistance, minDistance }) => Math.max(minDistance, desiredDistance - 1)
  };
  const player = createPlayerController({ world, cameraRig });
  assert.equal(poses.length, 0);
  player.orbit(100, 20);
  assert.equal(poses.length, 1);
  assert.ok(poses[0].yaw > 0);
  player.zoom(-1.25);
  assert.equal(poses.length, 2);
  assert.equal(poses[1].distance, 3.25);
  assert.equal(player.getState().distance, 4.25);
});
