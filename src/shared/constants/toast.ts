import type { ToastViewportProps } from "@astryxdesign/core/Toast";

/** Where every toast appears. Set once, on the viewport in `AppShell`, never per call. */
export const TOAST_POSITION: NonNullable<ToastViewportProps["position"]> = "topEnd";

/**
 * On a phone a toast spans the whole width, so at the very top it would sit over the shell's top
 * bar (the menu and account buttons). The viewport starts below that bar instead: the bar is
 * `h-14` (56px) inside the panel's 12px outer gutter, 68px.
 */
export const TOAST_INSET_BELOW_TOP_BAR_PX = 68;

/** How long a toast stays: long enough to read a short message, short enough not to pile up. */
export const TOAST_AUTO_HIDE_MS = 3000;
