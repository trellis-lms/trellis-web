/**
 * Element full screen of the browser. iPhone Safari has none (`fullscreenEnabled` is absent there),
 * so every caller asks `isFullScreenSupported` first and keeps working without it.
 */
export function isFullScreenSupported(): boolean {
  return typeof document !== "undefined" && document.fullscreenEnabled === true;
}

export function isFullScreenActive(): boolean {
  return typeof document !== "undefined" && document.fullscreenElement !== null;
}

/** Browsers allow this only inside a user gesture: call it first in the click handler, before any await. */
export function requestFullScreen(): void {
  if (!isFullScreenSupported() || isFullScreenActive()) return;
  // A refusal (no gesture, a policy) leaves the page as it was; the exam page then offers the bar.
  document.documentElement.requestFullscreen().catch(() => undefined);
}

export function exitFullScreen(): void {
  if (!isFullScreenActive()) return;
  document.exitFullscreen().catch(() => undefined);
}
