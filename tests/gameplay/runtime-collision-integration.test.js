import test from "node:test";
import assert from "node:assert/strict";
import { createGameplayRuntime } from "../../src/gameplay/runtime-adapter.js";
import { createTerrainCollisionAdapter, createCollisionCameraRig } from "../../src/gameplay/scene-collision-adapter.js";

test("runtime uses renderer terrain sweeps for movement and grounded state", () => {
  const sweeps = [];
  const world = createTerrainCollisionAdapter({
    sweepCapsule(query) {
      sweeps.push(query);
      const next = {
        x: query.position.x + query.displacement.x,
        y: Math.max(0, query.position.y + query.displacement.y),
        z: query.position.z + query.displacement.z
      };
      return { position: next, grounded: next.y === 0 };
    }
  });
  const runtime = createGameplayRuntime({ world, initialPosition: { x: 0, y: 0, z: 0 } });

  runtime.tick(1 / 60); // establish contact from the authoritative scene sweep
  runtime.keyDown("KeyW");
  const state = runtime.tick(1 / 60);

  assert.ok(sweeps.length >= 2, "initial grounding and movement must both query terrain");
  assert.ok(state.position.z < 0, "forward input must move through the scene adapter");
  assert.equal(state.grounded, true);
  assert.equal(sweeps.at(-1).radius, 0.38);
  assert.equal(sweeps.at(-1).height, 1.75);

  runtime.reset();
  assert.deepEqual(runtime.controller.getState().position, { x: 0, y: 0, z: 0 });
  runtime.dispose();
});

test("camera raycast obstruction is applied to immediate orbit and zoom without changing desired zoom", () => {
  const poses = [];
  const cameraRig = createCollisionCameraRig({
    camera: {
      raycast({ origin, direction, maxDistance }) {
        assert.deepEqual(origin, { x: 1, y: 1.435, z: 2 });
        assert.ok(Math.abs(Math.hypot(direction.x, direction.y, direction.z) - 1) < 1e-10);
        assert.ok(maxDistance > 0);
        return { distance: 0.9 };
      }
    },
    setOrbit: pose => poses.push(pose)
  });
  const world = createTerrainCollisionAdapter({
    sweepCapsule({ position, displacement }) {
      const y = Math.max(0, position.y + displacement.y);
      return {
        position: { x: position.x + displacement.x, y, z: position.z + displacement.z },
        grounded: y === 0
      };
    }
  });
  const runtime = createGameplayRuntime({
    world,
    cameraRig,
    initialPosition: { x: 1, y: 0, z: 2 }
  });

  runtime.controller.orbit(30, 0);
  assert.equal(poses.length, 1, "orbit should synchronize the real camera immediately");
  assert.ok(Math.abs(poses[0].distance - 0.72) < 1e-10);
  assert.equal(runtime.controller.getState().distance, 5.5, "obstruction must not overwrite desired zoom");

  runtime.controller.zoom(1);
  assert.equal(poses.length, 2);
  assert.ok(Math.abs(poses[1].distance - 0.72) < 1e-10);
  assert.equal(runtime.controller.getState().distance, 6.5);

  runtime.reset();
  assert.equal(poses.length, 3, "reset should also synchronize the collision-aware camera");
  assert.ok(Math.abs(poses[2].distance - 0.72) < 1e-10);
  runtime.dispose();
});
