import test from "node:test";
import assert from "node:assert/strict";
import { createGameplayRuntime } from "../../src/gameplay/runtime-adapter.js";

function makeWorld() {
  const calls = [];
  return {
    calls,
    moveCapsule({ position, displacement }) {
      calls.push(displacement);
      const y = Math.max(0, position.y + displacement.y);
      return {
        position: {
          x: position.x + displacement.x,
          y,
          z: position.z + displacement.z
        },
        grounded: y === 0
      };
    }
  };
}

test("runtime connects keyboard movement, sprint and host collision adapter", () => {
  const world = makeWorld();
  const runtime = createGameplayRuntime({ world });
  runtime.keyDown("KeyW");
  runtime.tick(1 / 60);
  const walkDistance = Math.hypot(world.calls.at(-1).x, world.calls.at(-1).z);
  runtime.keyDown("ShiftLeft");
  runtime.tick(1 / 60);
  const sprintDistance = Math.hypot(world.calls.at(-1).x, world.calls.at(-1).z);
  assert.ok(sprintDistance > walkDistance);
  assert.ok(runtime.controller.getState().position.z < 0);
  runtime.keyUp("KeyW");
  runtime.keyUp("ShiftLeft");
  runtime.dispose();
});

test("runtime connects virtual touch stick and one-shot jump input", () => {
  const runtime = createGameplayRuntime({ world: makeWorld() });
  runtime.tick(1 / 60);
  runtime.setMoveInput({ forward: 0.75, strafe: -0.25, sprint: true, jumpPressed: true });
  const state = runtime.tick(1 / 60);
  assert.ok(state.position.z < 0);
  assert.ok(state.position.x < 0);
  assert.ok(state.velocityY > 0);
  runtime.setMoveInput({ forward: 0, strafe: 0 });
  const next = runtime.tick(1 / 60);
  assert.ok(next.velocityY < state.velocityY);
  runtime.dispose();
});

test("runtime routes mouse and touch camera gestures into the controller", () => {
  const runtime = createGameplayRuntime({ world: makeWorld() });
  runtime.pointerDown({ id: 1, x: 0, y: 0 });
  runtime.pointerMove({ id: 1, x: 100, y: 20 });
  runtime.pointerUp(1);
  assert.ok(runtime.controller.getState().yaw > 0);
  const before = runtime.controller.getState().distance;
  runtime.touchStart([{ id: 1, x: 0, y: 0 }, { id: 2, x: 0, y: 100 }]);
  runtime.touchMove([{ id: 1, x: 0, y: -20 }, { id: 2, x: 0, y: 120 }]);
  assert.ok(runtime.controller.getState().distance < before);
  runtime.dispose();
});

test("runtime reset clears inputs and restores the initial player/camera state", () => {
  const world = makeWorld();
  const runtime = createGameplayRuntime({ world, initialPosition: { x: 5, y: 0, z: 8 } });
  runtime.keyDown("KeyW");
  runtime.pointerDown({ id: 1, x: 0, y: 0 });
  runtime.pointerMove({ id: 1, x: 50, y: 0 });
  runtime.reset();
  assert.deepEqual(runtime.controller.getState().position, { x: 5, y: 0, z: 8 });
  assert.equal(runtime.controller.getState().yaw, 0);
  runtime.tick(1 / 60);
  assert.equal(runtime.controller.getState().position.z, 8);
  runtime.dispose();
});

test("fullscreen actions delegate to host and disposal rejects further updates", async () => {
  let requested = 0, exited = 0;
  const runtime = createGameplayRuntime({
    world: makeWorld(),
    host: {
      requestFullscreen: async () => { requested += 1; },
      exitFullscreen: async () => { exited += 1; }
    }
  });
  assert.equal(await runtime.toggleFullscreen(false), true);
  assert.equal(await runtime.toggleFullscreen(true), true);
  assert.equal(requested, 1);
  assert.equal(exited, 1);
  runtime.dispose();
  assert.equal(runtime.disposed, true);
  assert.throws(() => runtime.tick(1 / 60), /disposed/);
});

test("pointer cancellation releases a camera drag without changing camera pose", () => {
  const runtime = createGameplayRuntime({ world: makeWorld() });
  runtime.pointerDown({ id: 9, x: 10, y: 10 });
  assert.equal(runtime.pointerCancel(9), true);
  const before = runtime.controller.getState();
  runtime.pointerMove({ id: 9, x: 100, y: 100 });
  assert.deepEqual(runtime.controller.getState(), before);
  runtime.dispose();
});

test("input cancellation clears held keyboard and touch controls and camera gestures", () => {
  const runtime = createGameplayRuntime({ world: makeWorld() });
  runtime.keyDown("KeyW");
  runtime.setMoveInput({ forward: 1, sprint: true });
  runtime.pointerDown({ id: 2, x: 0, y: 0 });
  runtime.cancelTransientInput();
  const before = runtime.controller.getState();
  const after = runtime.tick(1 / 60);
  assert.deepEqual(after.position, before.position);
  assert.equal(after.velocityY < 0, true); // gravity continues; horizontal input is gone
  runtime.pointerMove({ id: 2, x: 200, y: 200 });
  assert.equal(runtime.controller.getState().yaw, 0);
  runtime.dispose();
});

test("touch cancellation is safe and resets movement state", () => {
  const runtime = createGameplayRuntime({ world: makeWorld() });
  runtime.setMoveInput({ forward: 1, strafe: 1, sprint: true });
  runtime.touchStart([{ id: 1, x: 0, y: 0 }]);
  runtime.touchCancel();
  const before = runtime.controller.getState().position;
  const after = runtime.tick(1 / 60).position;
  assert.deepEqual(after, before);
  runtime.dispose();
});
