export const AREA_IDS = {
  LEARNER: "learner",
  INSTRUCTOR: "instructor",
  ADMIN: "admin",
} as const;

/**
 * `fixture` entries exist only while the auth domain is mocked; an entry without a mode shows in
 * both. (The learner area has one list: its screens read the sample store where one is mounted.)
 */
export const NAV_MODES = { FIXTURE: "fixture" } as const;

/** Icons are named here and resolved to components by the shell, so this module stays server-safe. */
export const NAV_ICON_KEYS = [
  "bell",
  "bookOpen",
  "bookX",
  "captions",
  "languages",
  "circleUser",
  "clapperboard",
  "clipboardCheck",
  "fileText",
  "graduationCap",
  "history",
  "home",
  "layers",
  "layoutDashboard",
  "library",
  "listChecks",
  "lockKeyhole",
  "mail",
  "megaphone",
  "notebookPen",
  "messageSquare",
  "lightbulb",
  "rotateCcw",
  "settings",
  "shieldCheck",
  "sparkles",
  "users",
] as const;

/** Sidebar entries that open something over the current screen instead of going to a page. */
export const NAV_ACTIONS = { FEEDBACK: "feedback" } as const;
