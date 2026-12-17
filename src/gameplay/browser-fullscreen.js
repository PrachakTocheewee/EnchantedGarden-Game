/**
 * Browser fullscreen bridge for the renderer-owned game surface.
 *
 * Pass the actual canvas/container and its ownerDocument from the renderer.
 * No DOM globals are read at module import time, so gameplay remains testable
 * in Node and safe to import during SSR.
 */
export function createBrowserFullscreenHost({ element, documentRef = element?.ownerDocument } = {}) {
  if (!element || !documentRef) {
    throw new TypeError("A renderer element and its ownerDocument are required");
  }

  return Object.freeze({
    get isFullscreen() {
      return documentRef.fullscreenElement === element;
    },
    async requestFullscreen() {
      if (typeof element.requestFullscreen !== "function") {
        throw new Error("Fullscreen API is not available for this game surface");
      }
      await element.requestFullscreen();
      return documentRef.fullscreenElement === element;
    },
    async exitFullscreen() {
      if (typeof documentRef.exitFullscreen !== "function") {
        throw new Error("Fullscreen exit API is not available in this browser");
      }
      if (documentRef.fullscreenElement === element) await documentRef.exitFullscreen();
      return documentRef.fullscreenElement !== element;
    }
  });
}
