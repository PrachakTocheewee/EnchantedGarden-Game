import test from "node:test";
import assert from "node:assert/strict";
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
    emit(type, event = {}) { for (const handler of listeners.get(type) ?? []) handler(event); }
  };
}

function runtime(calls) {
  return {
    keyDown: code => calls.push(["down", code]),
    keyUp: code => calls.push(["up", code]),
    cancelTransientInput() {},
    pointerDown() {}, pointerMove() {}, pointerUp() {}, pointerCancel() {},
    touchStart() {}, touchMove() {}, touchEnd() {}, touchCancel() {}, wheel() {}
  };
}

test("keyboard gameplay input does not steal keys from editable controls", () => {
  const win = target(), doc = target({ visibilityState: "visible" });
  const element = target({ ownerDocument: doc });
  const calls = [];
  const binding = bindGameplayBrowserInput({ runtime: runtime(calls), element, windowRef: win, documentRef: doc });

  win.emit("keydown", { code: "KeyW", target: { tagName: "INPUT" } });
  win.emit("keydown", { code: "Space", target: { isContentEditable: true } });
  win.emit("keydown", { code: "KeyW", target: { tagName: "CANVAS" } });
  win.emit("keyup", { code: "KeyW", target: { tagName: "INPUT" } });

  assert.deepEqual(calls, [["down", "KeyW"], ["up", "KeyW"]]);
  binding.dispose();
});

test("keyboard input recognizes nested editable targets", () => {
  const win = target(), doc = target();
  const element = target({ ownerDocument: doc });
  const calls = [];
  const binding = bindGameplayBrowserInput({ runtime: runtime(calls), element, windowRef: win, documentRef: doc });
  win.emit("keydown", { code: "KeyA", target: { closest: () => ({}) } });
  assert.deepEqual(calls, []);
  binding.dispose();
});
