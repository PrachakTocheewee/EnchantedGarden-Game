import test from "node:test";
import assert from "node:assert/strict";
import { createCameraCollisionRig } from "../../src/gameplay/camera-collision-adapter.js";

test("camera sphere cast shortens distance before a nearby obstruction", () => {
  let query, pose;
  const rig = createCameraCollisionRig({
    sphereCast: value => { query = value; return { distance: 2.1 }; },
    setCameraOrbit: value => { pose = value; },
    radius: 0.3,
    safetyMargin: 0.15
  });
  const distance = rig.resolveDistance({
    target: { x: 1, y: 2, z: 3 }, yaw: 0, pitch: 0,
    desiredDistance: 6, minDistance: 2.2, maxDistance: 9
  });
  assert.ok(Math.abs(distance - 1.95) < 1e-10);
  assert.deepEqual(query.origin, { x: 1, y: 2, z: 3 });
  assert.equal(query.radius, 0.3);
  rig.setOrbit({ yaw: 0.5, pitch: 0.1, distance, target: query.origin });
  assert.ok(Math.abs(pose.distance - 1.95) < 1e-10);
  assert.notEqual(pose.target, query.origin);
});

test("camera keeps desired distance when sphere cast finds no obstruction", () => {
  const rig = createCameraCollisionRig({
    sphereCast: () => null,
    setCameraOrbit: () => {}
  });
  assert.equal(rig.resolveDistance({
    target: { x: 0, y: 1, z: 0 }, yaw: 1, pitch: -0.2,
    desiredDistance: 7, maxDistance: 8
  }), 7);
});

test("camera collision adapter validates renderer hooks", () => {
  assert.throws(() => createCameraCollisionRig({ setCameraOrbit() {} }), /sphereCast/);
  assert.throws(() => createCameraCollisionRig({ sphereCast() {} }), /setCameraOrbit/);
});
