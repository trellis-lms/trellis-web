/** Every value of the `as const` objects doubles as an i18n key segment under `mistakes.*`. */

export const MISTAKE_SOURCES = { EXAM: "exam", VIDEO: "video", OWN_SET: "ownSet" } as const;
export const MISTAKE_STATES = { OPEN: "open", FIXED: "fixed" } as const;
export const MISTAKE_SORTS = { RECENT: "recent", MOST_MISSED: "mostMissed" } as const;
export const MISTAKE_QUESTION_KINDS = {
  SINGLE: "single",
  MULTIPLE: "multiple",
  TRUE_FALSE: "trueFalse",
  STATEMENTS: "statements",
  FILL_BLANK: "fillBlank",
  ESSAY: "essay",
} as const;
export const MISTAKE_ANSWER_KINDS = { OPTIONS: "options", TEXT: "text" } as const;
export const MISTAKE_PRACTICE_SIZE = 10;
export const MISTAKE_PAGE_SIZE = 10;
/** The largest page the server gives. */
export const MISTAKE_PAGE_SIZE_MAX = 100;
/** The places the filter offers, the latest first; the search finds the older ones. */
export const MISTAKE_ORIGIN_PAGE_SIZE = 50;

export const MISTAKE_API = {
  LIST: "/api/me/mistakes",
  SUMMARY: "/api/me/mistakes/summary",
  ORIGINS: "/api/me/mistakes/origins",
  PRACTICE: "/api/me/mistakes/practice",
  RETRIES: "/api/me/mistakes/:id/retries",
} as const;
