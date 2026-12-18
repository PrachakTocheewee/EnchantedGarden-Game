import test from "node:test";
import assert from "node:assert/strict";
import { createPlayerController, readGameplayInput } from "../../src/gameplay/player-controller.mjs";

test("walk input moves relative to camera yaw and caps diagonal magnitude", () => {
  const p = createPlayerController();
  p.setInput({ forward: 1, right: 1 });
  const s = p.update(0.05);
  assert.ok(Math.abs(Math.hypot(s.position.x, s.position.z) - 3.2 * 0.05) < 1e-8);
  assert.ok(s.moving);
});

test("run is faster than walk and jump only starts while grounded", () => {
  const walk = createPlayerController(); walk.setInput({ forward: 1 }); walk.update(0.05);
  const run = createPlayerController(); run.setInput({ forward: 1, run: true }); run.update(0.05);
  assert.ok(Math.hypot(run.snapshot().position.x, run.snapshot().position.z) > Math.hypot(walk.snapshot().position.x, walk.snapshot().position.z));
  assert.equal(run.jump(), true);
  assert.equal(run.jump(), false);
});

test("collision adapter owns final position and grounded state", () => {
  const calls = [];
  const p = createPlayerController({ collision: { moveCapsule(pos, delta, radius, height) {
    calls.push({ radius, height });
    return { position: { x: pos.x + delta.x, y: 0, z: pos.z + delta.z }, grounded: true };
  } } });
  p.setInput({ forward: 1 }); const s = p.update(0.016);
  assert.equal(calls.length, 1);
  assert.equal(s.position.y, 0);
  assert.equal(s.grounded, true);
});

test("camera orbit, zoom and reset stay within configured limits", () => {
  const p = createPlayerController({ minPitch: -0.5, maxPitch: 0.5, minDistance: 2, maxDistance: 6 });
  p.look(100, -1000); p.zoom(-100);
  assert.ok(p.snapshot().pitch <= 0.5);
  assert.equal(p.snapshot().cameraDistance, 2);
  p.reset({ x: 4, y: 0, z: -3 });
  assert.deepEqual(p.snapshot().position, { x: 4, y: 0, z: -3 });
  assert.equal(p.snapshot().yaw, 0);
});

test("keyboard and touch controls normalize to one input contract", () => {
  const input = readGameplayInput({ keys: new Set(["KeyW", "ShiftLeft"]), joystick: { x: 0.25, y: 0.2 }, jumpButton: true });
  assert.equal(input.forward, 0.8);
  assert.equal(input.right, 0.25);
  assert.equal(input.run, true);
  assert.equal(input.jump, true);
});
