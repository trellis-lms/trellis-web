import type { CSSProperties } from "react";

/**
 * On a phone the popup is a bottom sheet, which `Popover` opens at almost full height. It takes the
 * height of its content instead, and scrolls past this, so the video and caption stay in sight.
 */
export const WORD_POPUP_STYLE: CSSProperties = { height: "fit-content", maxHeight: "70dvh" };
