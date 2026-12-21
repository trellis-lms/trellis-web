/** Every value doubles as an i18n key segment under `adminCaptions.*`. */

export const CAPTION_SOURCE_IDS = {
  YOUTUBE: "youtube",
  DAMI: "dami",
  SUPADATA: "supadata",
  STREAMERS: "streamers",
  DEAPI: "deapi",
} as const;

/** What the admin reads first on a row: whether the next video can use this source, and why not. */
export const CAPTION_SOURCE_STATES = {
  ACTIVE: "active",
  OFF: "off",
  NO_KEY: "noKey",
  RESTING: "resting",
  CAPPED: "capped",
} as const;

export const CAPTION_CHANGE_KINDS = {
  ENABLED: "enabled",
  DISABLED: "disabled",
  MOVED: "moved",
  LIMITED: "limited",
} as const;

export const CAPTION_WARNINGS = {
  ALL_OFF: "allOff",
  MISSING_KEY: "missingKey",
} as const;

export const CAPTION_ERRORS = {
  FORBIDDEN: "forbidden",
  CONFLICT: "conflict",
  FAILURE: "failure",
} as const;

export const MOVE_DIRECTIONS = { UP: -1, DOWN: 1 } as const;

/** Costs are whole millionths of a dollar: one Dami transcript is 900, too small for cents. */
export const MICROS_PER_DOLLAR = 1_000_000;
export const CAPTION_CURRENCY = "USD";
export const CAPTION_LIMITS = {
  MAX_DOLLARS: 100,
  DOLLAR_STEP: 0.01,
  MAX_CALLS: 10_000,
} as const;
