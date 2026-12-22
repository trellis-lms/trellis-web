import type {
  CAPTION_CHANGE_KINDS,
  CAPTION_ERRORS,
  CAPTION_KEY_CHANGE_KINDS,
  CAPTION_KEY_ERRORS,
  CAPTION_KEY_STATES,
  CAPTION_PROVIDERS,
  CAPTION_SOURCE_IDS,
  CAPTION_SOURCE_STATES,
  CAPTION_USAGE_METRICS,
  CAPTION_USAGE_PERIODS,
  CAPTION_WARNINGS,
  MOVE_DIRECTIONS,
} from "./captionSources.constants";

export type CaptionSourceId = (typeof CAPTION_SOURCE_IDS)[keyof typeof CAPTION_SOURCE_IDS];
export type CaptionSourceState = (typeof CAPTION_SOURCE_STATES)[keyof typeof CAPTION_SOURCE_STATES];
export type CaptionWarning = (typeof CAPTION_WARNINGS)[keyof typeof CAPTION_WARNINGS];
export type CaptionError = (typeof CAPTION_ERRORS)[keyof typeof CAPTION_ERRORS];
export type CaptionProviderId = (typeof CAPTION_PROVIDERS)[keyof typeof CAPTION_PROVIDERS];
export type CaptionKeyState = (typeof CAPTION_KEY_STATES)[keyof typeof CAPTION_KEY_STATES];
export type CaptionKeyError = (typeof CAPTION_KEY_ERRORS)[keyof typeof CAPTION_KEY_ERRORS];
export type CaptionUsageMetric = (typeof CAPTION_USAGE_METRICS)[keyof typeof CAPTION_USAGE_METRICS];
export type CaptionUsagePeriod = (typeof CAPTION_USAGE_PERIODS)[keyof typeof CAPTION_USAGE_PERIODS];
export type MoveDirection = (typeof MOVE_DIRECTIONS)[keyof typeof MOVE_DIRECTIONS];

/** One line of the policy. The position in the list is the order of use. */
export type CaptionSourceSetting = {
  id: CaptionSourceId;
  enabled: boolean;
  /** Spending allowed per UTC day; null for a source that has no price per call. */
  dailyCostCapMicros: number | null;
  /** Calls allowed per UTC day; null for no limit. */
  dailyCallCap: number | null;
};

/** What the worker reports and what today's calls add up to. The admin never edits this. */
export type CaptionSourceActivity = {
  id: CaptionSourceId;
  restingUntil: string | null;
  calls: number;
  successes: number;
  costMicros: number;
};

/** What may be shown about a provider's key. The key itself is write-only and never comes back. */
export type CaptionProviderKey = {
  provider: CaptionProviderId;
  /** Null while no key is saved. */
  saved: { lastFour: string; by: string; at: string } | null;
  /** The provider refused this key; a new one clears it. */
  isRejected: boolean;
};

export type CaptionUsage = { calls: number; successes: number; costMicros: number };
/** One UTC day (`YYYY-MM-DD`) of an account. It outlives the key: a replaced key continues the series. */
export type CaptionUsageDay = CaptionUsage & { day: string };

export type CaptionPolicyChange = {
  kind: (typeof CAPTION_CHANGE_KINDS)[keyof typeof CAPTION_CHANGE_KINDS];
  sourceId: CaptionSourceId;
};
export type CaptionKeyChange = {
  kind: (typeof CAPTION_KEY_CHANGE_KINDS)[keyof typeof CAPTION_KEY_CHANGE_KINDS];
  provider: CaptionProviderId;
};
export type CaptionChange = CaptionPolicyChange | CaptionKeyChange;
export type CaptionHistoryEntry = { id: string; at: string; author: string; changes: CaptionChange[] };

export type CaptionSourcesModel = {
  version: number;
  settings: CaptionSourceSetting[];
  activity: CaptionSourceActivity[];
  keys: CaptionProviderKey[];
  /** Finished days, oldest first; today is still in `activity`. */
  pastUsage: Record<CaptionProviderId, CaptionUsageDay[]>;
  history: CaptionHistoryEntry[];
};

export type CaptionPolicySave = { expectedVersion: number; settings: CaptionSourceSetting[] };
export type CaptionPolicyResult =
  | { ok: true; model: CaptionSourcesModel }
  /** A conflict carries the model another admin saved, so the page can offer to load it. */
  | { ok: false; error: CaptionError; model?: CaptionSourcesModel };

/** `key: null` removes the saved key. */
export type CaptionKeySave = { provider: CaptionProviderId; key: string | null };
export type CaptionKeyResult =
  { ok: true; model: CaptionSourcesModel } | { ok: false; error: CaptionKeyError };
