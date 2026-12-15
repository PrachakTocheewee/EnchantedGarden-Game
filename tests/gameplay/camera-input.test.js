import test from "node:test";
import assert from "node:assert/strict";
import { createCameraInput, applyCameraGesture } from "../../src/gameplay/camera-input.js";
import { createPlayerController } from "../../src/gameplay/player-controller.js";

const world = { moveCapsule: ({ position }) => ({ position, grounded: true }) };

test("mouse drag emits continuous orbit deltas and ignores other pointers", () => {
  const input = createCameraInput();
  assert.equal(input.pointerDown({ id: 7, x: 10, y: 20 }), true);
  assert.deepEqual(input.pointerMove({ id: 8, x: 30, y: 40 }), { orbitX: 0, orbitY: 0 });
  assert.deepEqual(input.pointerMove({ id: 7, x: 25, y: 12 }), { orbitX: 15, orbitY: -8 });
  assert.equal(input.pointerUp(7), true);
  assert.deepEqual(input.pointerMove({ id: 7, x: 50, y: 50 }), { orbitX: 0, orbitY: 0 });
});

test("right and middle mouse buttons do not capture camera drag", () => {
  const input = createCameraInput();
  assert.equal(input.pointerDown({ button: 2 }), false);
  assert.deepEqual(input.pointerMove({ x: 10, y: 10 }), { orbitX: 0, orbitY: 0 });
});

test("wheel zoom is bounded and keeps direction predictable", () => {
  const input = createCameraInput();
  assert.deepEqual(input.wheel(-10000), { zoom: -1.5 });
  assert.deepEqual(input.wheel(50), { zoom: 0.5 });
});

test("single-finger drag orbits and two-finger pinch zooms", () => {
  const input = createCameraInput();
  input.touchStart([{ id: 1, x: 10, y: 10 }]);
  assert.deepEqual(input.touchMove([{ id: 1, x: 18, y: 4 }]), { orbitX: 8, orbitY: -6, zoom: 0 });
  input.touchStart([{ id: 1, x: 0, y: 0 }, { id: 2, x: 0, y: 100 }]);
  assert.equal(input.touchMove([{ id: 1, x: 0, y: -10 }, { id: 2, x: 0, y: 110 }]).zoom, -0.24);
  assert.equal(input.touchMove([{ id: 1, x: 0, y: 0 }, { id: 2, x: 0, y: 100 }]).zoom, 0.24);
});

test("gesture adapter drives existing controller orbit and zoom without renderer coupling", () => {
  const controller = createPlayerController({ world });
  const result = applyCameraGesture(controller, { orbitX: 100, orbitY: 20, zoom: -1 });
  assert.ok(Math.abs(result.yaw - 0.4) < 1e-9);
  assert.ok(Math.abs(result.pitch - (-0.04)) < 1e-9);
  assert.equal(result.distance, 4.5);
});

test("clear safely cancels an interrupted pointer or touch gesture", () => {
  const input = createCameraInput();
  input.pointerDown({ id: 1, x: 0, y: 0 });
  input.touchStart([{ id: 1, x: 0, y: 0 }]);
  input.clear();
  assert.deepEqual(input.pointerMove({ id: 1, x: 20, y: 20 }), { orbitX: 0, orbitY: 0 });
});
