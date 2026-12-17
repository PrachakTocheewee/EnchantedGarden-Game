import test from "node:test";
import assert from "node:assert/strict";
import { bindGameplayBrowserInput } from "../../src/gameplay/browser-input-host.js";

function eventTarget(extra = {}) {
  const listeners = new Map();
  return {
    ...extra,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    emit(type, event = {}) { for (const fn of listeners.get(type) ?? []) fn(event); },
    count() { return [...listeners.values()].reduce((n, set) => n + set.size, 0); }
  };
}

function makeRuntime() {
  const calls = [];
  return {
    calls,
    keyDown: code => calls.push(["down", code]),
    keyUp: code => calls.push(["up", code]),
    pointerDown: sample => calls.push(["pointerDown", sample]),
    pointerMove: sample => calls.push(["pointerMove", sample]),
    pointerUp: id => calls.push(["pointerUp", id]),
    pointerCancel: id => calls.push(["pointerCancel", id]),
    wheel: delta => calls.push(["wheel", delta]),
    cancelTransientInput: () => calls.push(["cancel"])
  };
}

test("browser host forwards keyboard and pointer input and prevents game scroll", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc, setPointerCapture: id => captures.push(id) });
  const captures = [], runtime = makeRuntime();
  bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  let prevented = 0;
  win.emit("keydown", { code: "Space", preventDefault: () => prevented++ });
  win.emit("keyup", { code: "Space" });
  element.emit("pointerdown", { pointerId: 4, clientX: 10, clientY: 20, button: 0 });
  element.emit("pointermove", { pointerId: 4, clientX: 15, clientY: 24 });
  element.emit("pointerup", { pointerId: 4 });
  element.emit("wheel", { deltaY: 80, preventDefault: () => prevented++ });
  assert.equal(prevented, 2);
  assert.deepEqual(captures, [4]);
  assert.deepEqual(runtime.calls.map(call => call[0]), ["down", "up", "pointerDown", "pointerMove", "pointerUp", "wheel"]);
});

test("blur and hidden document clear transient input; dispose removes listeners", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc }), runtime = makeRuntime();
  const binding = bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  win.emit("blur");
  doc.visibilityState = "hidden";
  doc.emit("visibilitychange");
  assert.equal(runtime.calls.filter(call => call[0] === "cancel").length, 2);
  binding.dispose();
  assert.equal(binding.disposed, true);
  assert.equal(win.count() + doc.count() + element.count(), 0);
  binding.dispose();
  assert.equal(runtime.calls.filter(call => call[0] === "cancel").length, 3);
});

test("non-primary pointer and inactive key events are ignored", () => {
  const win = eventTarget(), doc = eventTarget(), element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc, shouldHandle: () => false });
  win.emit("keydown", { code: "KeyW" });
  win.emit("keyup", { code: "KeyW" });
  element.emit("pointerdown", { pointerId: 2, button: 0, clientX: 0, clientY: 0 });
  element.emit("pointermove", { pointerId: 2, clientX: 1, clientY: 1 });
  element.emit("pointerup", { pointerId: 2 });
  element.emit("pointercancel", { pointerId: 2 });
  assert.deepEqual(runtime.calls, []);
});
