import test from "node:test";
import assert from "node:assert/strict";
import { createGameplayRuntime } from "../../src/gameplay/runtime-adapter.js";
import { bindGameplayBrowserInput } from "../../src/gameplay/browser-input-host.js";

function target(extra = {}) {
  const listeners = new Map();
  return {
    ...extra,
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(handler);
    },
    removeEventListener(type, handler) { listeners.get(type)?.delete(handler); },
    emit(type, event = {}) {
      for (const handler of listeners.get(type) ?? []) handler(event);
    }
  };
}

function world() {
  return {
    moveCapsule({ position, displacement }) {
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

test("camera collision may override the preferred zoom minimum", () => {
  const poses = [];
  const runtime = createGameplayRuntime({
    world: world(),
    cameraRig: {
      resolveDistance: () => 0.45,
      setOrbit: pose => poses.push(pose)
    }
  });
  runtime.controller.orbit(0, 0);
  assert.equal(poses.at(-1).distance, 0.45,
    "a nearby obstacle must win over the preferred 2.2m zoom minimum");
  runtime.controller.zoom(1);
  assert.equal(poses.at(-1).distance, 0.45,
    "the obstruction resolver must remain authoritative after zoom input");
  runtime.dispose();
});

test("browser events drive the real runtime and synchronize orbit/pinch camera immediately", () => {
  const poses = [];
  const cameraRig = { setOrbit: pose => poses.push(pose) };
  const win = target();
  const doc = target({ visibilityState: "visible" });
  const element = target({ ownerDocument: doc, setPointerCapture() {} });
  const runtime = createGameplayRuntime({ world: world(), cameraRig });
  const binding = bindGameplayBrowserInput({
    runtime, element, windowRef: win, documentRef: doc
  });

  element.emit("pointerdown", {
    pointerId: 1, pointerType: "mouse", button: 0, clientX: 10, clientY: 10
  });
  element.emit("pointermove", {
    pointerId: 1, pointerType: "mouse", clientX: 110, clientY: 30
  });
  assert.equal(poses.length, 1, "mouse orbit must reach renderer before a movement tick");
  assert.ok(poses[0].yaw > 0);

  element.emit("pointerup", { pointerId: 1, pointerType: "mouse" });
  element.emit("pointerdown", {
    pointerId: 2, pointerType: "touch", button: 0, clientX: 0, clientY: 0
  });
  element.emit("pointermove", {
    pointerId: 2, pointerType: "touch", clientX: 8, clientY: 4
  });
  assert.equal(poses.length, 2, "single-touch orbit must synchronize immediately");

  element.emit("pointerdown", {
    pointerId: 3, pointerType: "touch", button: 0, clientX: 0, clientY: 100
  });
  const beforePinch = runtime.controller.getState().distance;
  element.emit("pointermove", {
    pointerId: 3, pointerType: "touch", clientX: 0, clientY: 130
  });
  assert.ok(runtime.controller.getState().distance < beforePinch);
  assert.equal(poses.length, 3, "pinch zoom must synchronize immediately");

  binding.dispose();
  runtime.dispose();
});

test("keyboard movement, fullscreen delegation and reset remain host-owned", async () => {
  const win = target();
  const doc = target({ visibilityState: "visible" });
  const element = target({ ownerDocument: doc });
  let requested = 0;
  const poses = [];
  const runtime = createGameplayRuntime({
    world: world(),
    cameraRig: { setOrbit: pose => poses.push(pose) },
    initialPosition: { x: 2, y: 0, z: 3 },
    host: { requestFullscreen: async () => { requested += 1; } }
  });
  const binding = bindGameplayBrowserInput({
    runtime, element, windowRef: win, documentRef: doc
  });

  win.emit("keydown", { code: "KeyW", preventDefault() {} });
  const moved = runtime.tick(1 / 60);
  assert.ok(moved.position.z < 3, "W should move relative to the current camera heading");
  win.emit("keyup", { code: "KeyW" });

  assert.equal(await runtime.toggleFullscreen(false), true);
  assert.equal(requested, 1);
  runtime.controller.orbit(120, 0);
  runtime.reset();
  assert.equal(runtime.controller.getState().position.x, 2);
  assert.equal(runtime.controller.getState().position.z, 3);
  assert.equal(runtime.controller.getState().yaw, 0);
  assert.equal(poses.at(-1).yaw, 0, "reset should restore renderer camera immediately");

  binding.dispose();
  runtime.dispose();
});
