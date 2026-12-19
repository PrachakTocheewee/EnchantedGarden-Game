import test from "node:test";
import assert from "node:assert/strict";
import { bindBrowserControls } from "../../src/gameplay/browser-controls.js";
import { createInputState } from "../../src/gameplay/player-controller.js";

function eventHost() {
  const listeners = new Map();
  return {
    listeners,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    emit(type, event = {}) {
      for (const fn of [...(listeners.get(type) ?? [])]) fn({
        preventDefault() {}, ...event
      });
    }
  };
}

test("keyboard events map into shared gameplay input and blur clears stuck keys", () => {
  const target = eventHost(), canvas = eventHost(), input = createInputState();
  const player = { orbit() {}, zoom() {} };
  const controls = bindBrowserControls({ target, canvas, input, player });
  target.emit("keydown", { code: "KeyW" });
  assert.equal(controls.read().forward, 1);
  target.emit("blur");
  assert.equal(controls.read().forward, 0);
  controls.dispose();
});

test("mouse and touch pointer drags orbit camera; unrelated pointers are ignored", () => {
  const target = eventHost(), canvas = eventHost(), input = createInputState();
  const orbits = [];
  const player = { orbit: (...args) => orbits.push(args), zoom() {} };
  const controls = bindBrowserControls({ target, canvas, input, player });
  canvas.emit("pointerdown", { pointerId: 4, clientX: 10, clientY: 20, button: 0 });
  canvas.emit("pointermove", { pointerId: 5, clientX: 100, clientY: 100 });
  canvas.emit("pointermove", { pointerId: 4, clientX: 30, clientY: 25 });
  assert.deepEqual(orbits, [[20, 5, 0.004]]);
  canvas.emit("pointerup", { pointerId: 4 });
  canvas.emit("pointermove", { pointerId: 4, clientX: 80, clientY: 80 });
  assert.equal(orbits.length, 1);
  controls.dispose();
});

test("wheel zooms, touch snapshots are forwarded, and dispose removes listeners", () => {
  const target = eventHost(), canvas = eventHost(), input = createInputState();
  const zooms = [];
  const controls = bindBrowserControls({
    target, canvas, input, player: { orbit() {}, zoom: value => zooms.push(value) }
  });
  canvas.emit("wheel", { deltaY: 100 });
  assert.equal(zooms[0], 0.15);
  controls.setTouch({ forward: 0.75, sprint: true });
  assert.equal(controls.read().forward, 0.75);
  assert.equal(controls.read().sprint, true);
  controls.dispose();
  assert.equal(target.listeners.get("keydown").size, 0);
  assert.deepEqual(controls.read(), { forward: 0, strafe: 0, sprint: false, jumpPressed: false });
});
