import type { ToastViewportProps } from "@astryxdesign/core/Toast";

/** Where every toast appears. Set once, on the viewport in `AppShell`, never per call. */
export const TOAST_POSITION: NonNullable<ToastViewportProps["position"]> = "bottomEnd";

/** How long a toast stays: long enough to read a short message, short enough not to pile up. */
export const TOAST_AUTO_HIDE_MS = 3000;
