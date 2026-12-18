import test from "node:test";
import assert from "node:assert/strict";
import { createTerrainCollisionAdapter, createCollisionCameraRig } from "../../src/gameplay/scene-collision-adapter.js";

test("terrain adapter forwards capsule sweep in world units and normalizes result", () => {
  let query;
  const world = createTerrainCollisionAdapter({
    sweepCapsule(value) {
      query = value;
      return { position: { x: 2, y: 1.5, z: -4 }, grounded: true };
    }
  });
  const result = world.moveCapsule({
    position: { x: 1, y: 1, z: -4 },
    displacement: { x: 1, y: 0.5, z: 0 },
    radius: 0.4,
    height: 1.8
  });
  assert.deepEqual(query.position, { x: 1, y: 1, z: -4 });
  assert.deepEqual(query.displacement, { x: 1, y: 0.5, z: 0 });
  assert.equal(query.radius, 0.4);
  assert.equal(query.height, 1.8);
  assert.deepEqual(result, {
    position: { x: 2, y: 1.5, z: -4 },
    grounded: true,
    hitCeiling: false
  });
});

test("terrain adapter refuses an absent real sweep instead of silently using flat ground", () => {
  assert.throws(() => createTerrainCollisionAdapter({ sampleHeight: () => 0 }), /sweepCapsule is required/);
});

test("terrain adapter rejects invalid collision positions", () => {
  const world = createTerrainCollisionAdapter({ sweepCapsule: () => ({ position: { x: NaN, y: 0, z: 0 } }) });
  assert.throws(() => world.moveCapsule({}), /finite world-space position/);
});

test("camera rig shortens orbit before a tree or wall and preserves unobstructed distance", () => {
  let sent;
  const rig = createCollisionCameraRig({
    camera: { raycast: ({ maxDistance }) => maxDistance > 3 ? { distance: 2.1 } : null },
    setOrbit: pose => { sent = pose; }
  });
  assert.ok(Math.abs(rig.resolveDistance({ target: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, desiredDistance: 5 }) - 1.92) < 1e-9);
  assert.equal(rig.resolveDistance({ target: {}, yaw: 0, pitch: 0, desiredDistance: 2 }), 2);
  rig.setOrbit({ yaw: 1 });
  assert.deepEqual(sent, { yaw: 1 });
});

test("camera rig validates required scene-owned interfaces", () => {
  assert.throws(() => createCollisionCameraRig({ setOrbit() {} }), /camera.raycast is required/);
  assert.throws(() => createCollisionCameraRig({ camera: { raycast() {} } }), /setOrbit callback is required/);
});
