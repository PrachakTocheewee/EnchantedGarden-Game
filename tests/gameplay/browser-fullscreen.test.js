import test from "node:test";
import assert from "node:assert/strict";
import { createBrowserFullscreenHost } from "../../src/gameplay/browser-fullscreen.js";

function makeHost() {
  const documentRef = { fullscreenElement: null };
  const element = {
    ownerDocument: documentRef,
    async requestFullscreen() { documentRef.fullscreenElement = element; },
  };
  documentRef.exitFullscreen = async () => { documentRef.fullscreenElement = null; };
  return { element, documentRef };
}

test("browser fullscreen host enters and exits only for the renderer surface", async () => {
  const { element, documentRef } = makeHost();
  const host = createBrowserFullscreenHost({ element, documentRef });
  assert.equal(host.isFullscreen, false);
  assert.equal(await host.requestFullscreen(), true);
  assert.equal(host.isFullscreen, true);
  assert.equal(await host.exitFullscreen(), true);
  assert.equal(host.isFullscreen, false);
});

test("fullscreen host does not exit another element's fullscreen session", async () => {
  const { element, documentRef } = makeHost();
  const other = {};
  documentRef.fullscreenElement = other;
  let exitCalls = 0;
  documentRef.exitFullscreen = async () => { exitCalls += 1; documentRef.fullscreenElement = null; };
  const host = createBrowserFullscreenHost({ element, documentRef });
  assert.equal(await host.exitFullscreen(), true);
  assert.equal(exitCalls, 0);
  assert.equal(documentRef.fullscreenElement, other);
});

test("fullscreen host reports unsupported browser APIs explicitly", async () => {
  const { element, documentRef } = makeHost();
  delete element.requestFullscreen;
  const host = createBrowserFullscreenHost({ element, documentRef });
  await assert.rejects(host.requestFullscreen(), /not available/);
});

test("fullscreen host requires an injected renderer element and document", () => {
  assert.throws(() => createBrowserFullscreenHost(), /renderer element/);
});
