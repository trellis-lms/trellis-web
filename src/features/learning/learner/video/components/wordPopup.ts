import type { CSSProperties } from "react";

/** The popover takes the height of its content, and scrolls past this. */
export const WORD_POPUP_STYLE: CSSProperties = { height: "fit-content", maxHeight: "70dvh" };
/** A phone under a finger, upright or turned: the word opens in a sheet. */
export const WORD_SHEET_QUERY =
  "(pointer: coarse) and (max-width: 767px), (pointer: coarse) and (max-height: 500px)";
