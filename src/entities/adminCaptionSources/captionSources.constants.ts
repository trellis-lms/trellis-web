/** Every value doubles as an i18n key segment under `adminCaptions.*`. */

export const CAPTION_SOURCE_IDS = {
  YOUTUBE: "youtube",
  DAMI: "dami",
  SUPADATA: "supadata",
  STREAMERS: "streamers",
  DEAPI: "deapi",
} as const;

/** The paying account behind a source. One key per account: every Apify source shares one. */
export const CAPTION_PROVIDERS = { APIFY: "apify", SUPADATA: "supadata" } as const;

export const CAPTION_KEY_STATES = { SAVED: "saved", MISSING: "missing", REJECTED: "rejected" } as const;

/** What the admin reads first on a row: whether the next video can use this source, and why not. */
export const CAPTION_SOURCE_STATES = {
  ACTIVE: "active",
  OFF: "off",
  NO_KEY: "noKey",
  KEY_REJECTED: "keyRejected",
  RESTING: "resting",
  CAPPED: "capped",
} as const;

export const CAPTION_CHANGE_KINDS = {
  ENABLED: "enabled",
  DISABLED: "disabled",
  MOVED: "moved",
  LIMITED: "limited",
} as const;

export const CAPTION_KEY_CHANGE_KINDS = { KEY_SAVED: "keySaved", KEY_REMOVED: "keyRemoved" } as const;

export const CAPTION_WARNINGS = {
  ALL_OFF: "allOff",
  MISSING_KEY: "missingKey",
  REJECTED_KEY: "rejectedKey",
} as const;

export const CAPTION_ERRORS = {
  FORBIDDEN: "forbidden",
  CONFLICT: "conflict",
  FAILURE: "failure",
} as const;

export const CAPTION_KEY_ERRORS = {
  FORBIDDEN: "forbidden",
  INVALID: "invalid",
  FAILURE: "failure",
} as const;

/** Catches a half-copied key. The provider alone decides whether a key really works. */
export const CAPTION_KEY_MIN_LENGTH = 16;
export const CAPTION_KEY_MAX_LENGTH = 200;
/** The only part of a saved key that anyone can see again. */
export const CAPTION_KEY_VISIBLE_CHARS = 4;

/** What a provider bills by, so what its usage chart plots. */
export const CAPTION_USAGE_METRICS = { COST: "cost", CALLS: "calls" } as const;
/** Days shown in the usage charts, today included. */
export const CAPTION_USAGE_PERIODS = { WEEK: 7, MONTH: 30 } as const;

export const MOVE_DIRECTIONS = { UP: -1, DOWN: 1 } as const;

/** Costs are whole millionths of a dollar: one Dami transcript is 900, too small for cents. */
export const MICROS_PER_DOLLAR = 1_000_000;
export const CAPTION_CURRENCY = "USD";
export const CAPTION_LIMITS = {
  MAX_DOLLARS: 100,
  DOLLAR_STEP: 0.01,
  MAX_CALLS: 10_000,
} as const;
