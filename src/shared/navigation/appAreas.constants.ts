export const AREA_IDS = {
  LEARNER: "learner",
  INSTRUCTOR: "instructor",
  ADMIN: "admin",
} as const;

/**
 * `live` entries talk to the real backend; `fixture` entries exist only while the auth domain is
 * mocked. A mocked learner sees the fixture set instead of the live one, never both.
 */
export const NAV_MODES = { LIVE: "live", FIXTURE: "fixture" } as const;

/** Icons are named here and resolved to components by the shell, so this module stays server-safe. */
export const NAV_ICON_KEYS = [
  "award",
  "barChart3",
  "bell",
  "bookOpen",
  "bookmark",
  "calendar",
  "circleUser",
  "clapperboard",
  "clipboardCheck",
  "fileText",
  "folder",
  "history",
  "home",
  "layers",
  "layoutDashboard",
  "layoutGrid",
  "library",
  "listChecks",
  "lockKeyhole",
  "megaphone",
  "messageSquare",
  "mic",
  "notebookPen",
  "rotateCcw",
  "settings",
  "shieldCheck",
  "sparkles",
  "users",
] as const;
