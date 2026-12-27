/** Which side of the product a guide belongs to; each role keeps its own switches. */
export const GUIDE_ROLES = { TEACHER: "teacher", STUDENT: "student" } as const;
export type GuideRole = (typeof GUIDE_ROLES)[keyof typeof GUIDE_ROLES];

/** The key a guide is stored under. A new guide adds one here and one entry to the guide registry. */
export const GUIDE_KEYS = { START: "start", WELCOME: "welcome", TOUR: "tour", REVIEW: "review" } as const;
export type GuideKey = (typeof GUIDE_KEYS)[keyof typeof GUIDE_KEYS];

/** `default`: never closed or switched, so the guide follows its own rule. */
export const GUIDE_STATES = { DEFAULT: "default", ON: "on", OFF: "off" } as const;
export type GuideState = (typeof GUIDE_STATES)[keyof typeof GUIDE_STATES];

export const GUIDE_PATHS = {
  LIST: "/api/me/guides",
  ITEM: "/api/me/guides/:role/:key",
  IMPORT: "/api/me/guides/import",
} as const;
