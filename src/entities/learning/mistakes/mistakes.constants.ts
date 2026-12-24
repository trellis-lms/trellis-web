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
