import type { ToastViewportProps } from "@astryxdesign/core/Toast";

/**
 * Where every toast appears, set once on the viewports through `useToastPosition`, never per call.
 * On a phone a dialog's buttons sit at the bottom edge, so toasts come from the top there.
 */
export const TOAST_POSITIONS = {
  DEFAULT: "bottomEnd",
  PHONE: "topEnd",
} as const satisfies Record<string, NonNullable<ToastViewportProps["position"]>>;

/** Tailwind's `sm` breakpoint, from below. */
export const PHONE_QUERY = "(max-width: 639px)";

/** How long a toast stays: long enough to read a short message, short enough not to pile up. */
export const TOAST_AUTO_HIDE_MS = 3000;

/** For a notice of several lines that nothing on screen repeats: long enough to read it through. */
export const LONG_TOAST_AUTO_HIDE_MS = 15_000;
