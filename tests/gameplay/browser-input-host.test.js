import test from "node:test";
import assert from "node:assert/strict";
import { bindGameplayBrowserInput } from "../../src/gameplay/browser-input-host.js";

function eventTarget(extra = {}) {
  const listeners = new Map();
  const captures = new Set();
  return {
    ...extra,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    emit(type, event = {}) { for (const fn of [...(listeners.get(type) ?? [])]) fn(event); },
    count() { return [...listeners.values()].reduce((n, set) => n + set.size, 0); },
    setPointerCapture(id) { captures.add(id); },
    hasPointerCapture(id) { return captures.has(id); },
    releasePointerCapture(id) { captures.delete(id); },
    activeCaptures() { return [...captures]; }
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
    touchStart: touches => calls.push(["touchStart", touches]),
    touchMove: touches => calls.push(["touchMove", touches]),
    touchEnd: touches => calls.push(["touchEnd", touches]),
    touchCancel: () => calls.push(["touchCancel"]),
    wheel: delta => calls.push(["wheel", delta]),
    cancelTransientInput: () => calls.push(["cancel"])
  };
}

test("browser host forwards keyboard and mouse pointer input and prevents game scroll", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  let prevented = 0;
  win.emit("keydown", { code: "Space", preventDefault: () => prevented++ });
  win.emit("keyup", { code: "Space" });
  element.emit("pointerdown", { pointerId: 4, pointerType: "mouse", clientX: 10, clientY: 20, button: 0 });
  element.emit("pointermove", { pointerId: 4, pointerType: "mouse", clientX: 15, clientY: 24 });
  element.emit("pointerup", { pointerId: 4, pointerType: "mouse" });
  element.emit("wheel", { deltaY: 80, preventDefault: () => prevented++ });
  assert.equal(prevented, 2);
  assert.deepEqual(runtime.calls.map(call => call[0]), ["down", "up", "pointerDown", "pointerMove", "pointerUp", "wheel"]);
});

test("touch Pointer Events route one-finger orbit and two-finger pinch snapshots", () => {
  const element = eventTarget({ ownerDocument: eventTarget() });
  const runtime = makeRuntime();
  bindGameplayBrowserInput({ runtime, element, windowRef: eventTarget(), documentRef: element.ownerDocument });
  element.emit("pointerdown", { pointerId: 1, pointerType: "touch", clientX: 10, clientY: 10, button: 0 });
  element.emit("pointermove", { pointerId: 1, pointerType: "touch", clientX: 20, clientY: 15 });
  element.emit("pointerdown", { pointerId: 2, pointerType: "touch", clientX: 20, clientY: 115, button: 0 });
  element.emit("pointermove", { pointerId: 2, pointerType: "touch", clientX: 20, clientY: 135 });
  element.emit("pointerup", { pointerId: 2, pointerType: "touch" });
  assert.deepEqual(runtime.calls.map(call => call[0]), ["touchStart", "touchMove", "touchStart", "touchMove", "touchEnd"]);
  assert.equal(runtime.calls[2][1].length, 2);
  assert.equal(runtime.calls[3][1].length, 2);
  assert.equal(runtime.calls[4][1].length, 1);
});

test("touch cancellation and lost capture cancel gestures; blur clears touch state", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  const binding = bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  element.emit("pointerdown", { pointerId: 1, pointerType: "touch", clientX: 0, clientY: 0, button: 0 });
  element.emit("lostpointercapture", { pointerId: 1, pointerType: "touch" });
  element.emit("pointerdown", { pointerId: 2, pointerType: "touch", clientX: 0, clientY: 0, button: 0 });
  win.emit("blur");
  assert.deepEqual(runtime.calls.map(call => call[0]), ["touchStart", "touchCancel", "touchStart", "cancel"]);
  binding.dispose();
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

test("inactive keys and pointers are ignored", () => {
  const win = eventTarget(), doc = eventTarget(), element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc, shouldHandle: () => false });
  win.emit("keydown", { code: "KeyW" });
  win.emit("keyup", { code: "KeyW" });
  element.emit("pointerdown", { pointerId: 2, pointerType: "mouse", button: 0, clientX: 0, clientY: 0 });
  element.emit("pointermove", { pointerId: 2, pointerType: "mouse", clientX: 1, clientY: 1 });
  element.emit("pointerup", { pointerId: 2, pointerType: "mouse" });
  element.emit("pointercancel", { pointerId: 2, pointerType: "mouse" });
  assert.deepEqual(runtime.calls, []);
});

test("keyup and pointer release are forwarded after game focus changes", () => {
  const win = eventTarget(), doc = eventTarget();
  const element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  let active = true;
  bindGameplayBrowserInput({
    runtime, element, windowRef: win, documentRef: doc,
    shouldHandle: () => active
  });
  win.emit("keydown", { code: "KeyW" });
  element.emit("pointerdown", { pointerId: 12, pointerType: "mouse", clientX: 5, clientY: 6, button: 0 });
  active = false;
  win.emit("keyup", { code: "KeyW" });
  element.emit("pointerup", { pointerId: 12, pointerType: "mouse" });
  assert.deepEqual(runtime.calls.map(call => call[0]), ["down", "pointerDown", "up", "pointerUp"]);
});

test("pagehide clears input before a page is suspended", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc }), runtime = makeRuntime();
  const binding = bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  win.emit("keydown", { code: "KeyW" });
  element.emit("pointerdown", { pointerId: 7, pointerType: "mouse", clientX: 2, clientY: 3, button: 0 });
  win.emit("pagehide");
  assert.deepEqual(runtime.calls.map(call => call[0]), ["down", "pointerDown", "cancel"]);
  binding.dispose();
});

test("game surface disables native touch gestures while bound and restores its prior inline policy", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc, style: { touchAction: "pan-y" } });
  const runtime = makeRuntime();
  const binding = bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  assert.equal(element.style.touchAction, "none");
  binding.dispose();
  assert.equal(element.style.touchAction, "pan-y");
});

test("touch-action management can be disabled by an embedding host", () => {
  const element = eventTarget({ ownerDocument: eventTarget(), style: { touchAction: "manipulation" } });
  const binding = bindGameplayBrowserInput({
    runtime: makeRuntime(), element, windowRef: eventTarget(),
    documentRef: element.ownerDocument, manageTouchAction: false
  });
  assert.equal(element.style.touchAction, "manipulation");
  binding.dispose();
  assert.equal(element.style.touchAction, "manipulation");
});

test("disposing during an active pointer gesture releases pointer capture", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  const binding = bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  element.emit("pointerdown", { pointerId: 42, pointerType: "touch", clientX: 4, clientY: 8, button: 0 });
  assert.deepEqual(element.activeCaptures(), [42]);
  binding.dispose();
  assert.deepEqual(element.activeCaptures(), []);
  assert.equal(runtime.calls.at(-1)[0], "cancel");
});

test("blur releases all captured pointers before clearing transient input", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  element.emit("pointerdown", { pointerId: 3, pointerType: "mouse", clientX: 1, clientY: 2, button: 0 });
  element.emit("pointerdown", { pointerId: 4, pointerType: "touch", clientX: 3, clientY: 4, button: 0 });
  win.emit("blur");
  assert.deepEqual(element.activeCaptures(), []);
  assert.equal(runtime.calls.at(-1)[0], "cancel");
});

test("late lostpointercapture after pointerup does not cancel a later pointer gesture", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });
  element.emit("pointerdown", { pointerId: 8, pointerType: "mouse", clientX: 0, clientY: 0, button: 0 });
  element.emit("pointerup", { pointerId: 8, pointerType: "mouse" });
  element.emit("pointerdown", { pointerId: 9, pointerType: "mouse", clientX: 10, clientY: 10, button: 0 });
  element.emit("lostpointercapture", { pointerId: 8, pointerType: "mouse" });
  assert.deepEqual(runtime.calls.map(call => call[0]), ["pointerDown", "pointerUp", "pointerDown"]);
  element.emit("pointermove", { pointerId: 9, pointerType: "mouse", clientX: 15, clientY: 12 });
  assert.equal(runtime.calls.at(-1)[0], "pointerMove");
  assert.equal(runtime.calls.at(-1)[1].id, 9);
});


test("late capture loss for a reused pointer id does not cancel its new gesture", () => {
  const win = eventTarget(), doc = eventTarget({ visibilityState: "visible" });
  const element = eventTarget({ ownerDocument: doc });
  const runtime = makeRuntime();
  bindGameplayBrowserInput({ runtime, element, windowRef: win, documentRef: doc });

  element.emit("pointerdown", { pointerId: 21, pointerType: "mouse", clientX: 0, clientY: 0, button: 0 });
  element.emit("pointerup", { pointerId: 21, pointerType: "mouse" });
  element.emit("pointerdown", { pointerId: 21, pointerType: "mouse", clientX: 10, clientY: 10, button: 0 });
  // The old gesture's delayed notification arrives while the new capture is active.
  element.emit("lostpointercapture", { pointerId: 21, pointerType: "mouse" });

  assert.deepEqual(runtime.calls.map(call => call[0]), ["pointerDown", "pointerUp", "pointerDown"]);
  element.emit("pointermove", { pointerId: 21, pointerType: "mouse", clientX: 15, clientY: 12 });
  assert.equal(runtime.calls.at(-1)[0], "pointerMove");
  assert.equal(runtime.calls.at(-1)[1].id, 21);
});
