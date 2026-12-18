import test from "node:test";
import assert from "node:assert/strict";
import { createPlayerController } from "../../src/gameplay/player-controller.js";

test("camera obstruction may pull the camera inside preferred zoom minimum", () => {
  let pose;
  const player = createPlayerController({
    world: {
      moveCapsule({ position, displacement }) {
        return {
          position: {
            x: position.x + displacement.x,
            y: Math.max(0, position.y + displacement.y),
            z: position.z + displacement.z
          },
          grounded: true
        };
      }
    },
    cameraRig: {
      resolveDistance: () => 0.02,
      setOrbit: value => { pose = value; }
    },
    config: { cameraCollisionMinDistance: 0.15 }
  });

  player.update({}, 1 / 60);

  assert.equal(pose.distance, 0.15);
  assert.equal(player.getState().distance, 5.5);
});

test("camera obstruction can never push camera farther than desired distance", () => {
  let pose;
  const player = createPlayerController({
    world: {
      moveCapsule({ position, displacement }) {
        return {
          position: {
            x: position.x + displacement.x,
            y: Math.max(0, position.y + displacement.y),
            z: position.z + displacement.z
          },
          grounded: true
        };
      }
    },
    cameraRig: {
      resolveDistance: () => 100,
      setOrbit: value => { pose = value; }
    }
  });

  player.update({}, 1 / 60);
  assert.equal(pose.distance, 5.5);
});

test("capsule collision receives the configured player dimensions", () => {
  let query;
  const player = createPlayerController({
    world: {
      moveCapsule: args => {
        query = args;
        return {
          position: args.position,
          grounded: true
        };
      }
    },
    config: { radius: 0.44, height: 1.9 }
  });

  player.update({}, 1 / 60);
  assert.equal(query.radius, 0.44);
  assert.equal(query.height, 1.9);
  assert.ok(Number.isFinite(query.displacement.x));
  assert.ok(Number.isFinite(query.displacement.y));
  assert.ok(Number.isFinite(query.displacement.z));
});
