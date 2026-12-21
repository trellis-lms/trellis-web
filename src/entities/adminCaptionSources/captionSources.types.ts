import type {
  CAPTION_CHANGE_KINDS,
  CAPTION_ERRORS,
  CAPTION_SOURCE_IDS,
  CAPTION_SOURCE_STATES,
  CAPTION_WARNINGS,
  MOVE_DIRECTIONS,
} from "./captionSources.constants";

export type CaptionSourceId = (typeof CAPTION_SOURCE_IDS)[keyof typeof CAPTION_SOURCE_IDS];
export type CaptionSourceState = (typeof CAPTION_SOURCE_STATES)[keyof typeof CAPTION_SOURCE_STATES];
export type CaptionWarning = (typeof CAPTION_WARNINGS)[keyof typeof CAPTION_WARNINGS];
export type CaptionError = (typeof CAPTION_ERRORS)[keyof typeof CAPTION_ERRORS];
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
  hasKey: boolean;
  restingUntil: string | null;
  calls: number;
  successes: number;
  costMicros: number;
};

export type CaptionChange = {
  kind: (typeof CAPTION_CHANGE_KINDS)[keyof typeof CAPTION_CHANGE_KINDS];
  sourceId: CaptionSourceId;
};
export type CaptionPolicyEntry = { version: number; at: string; author: string; changes: CaptionChange[] };

export type CaptionSourcesModel = {
  version: number;
  settings: CaptionSourceSetting[];
  activity: CaptionSourceActivity[];
  history: CaptionPolicyEntry[];
};

export type CaptionPolicySave = { expectedVersion: number; settings: CaptionSourceSetting[] };
export type CaptionPolicyResult =
  | { ok: true; model: CaptionSourcesModel }
  /** A conflict carries the model another admin saved, so the page can offer to load it. */
  | { ok: false; error: CaptionError; model?: CaptionSourcesModel };
