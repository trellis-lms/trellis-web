import {
  CAPTION_CHANGE_KINDS,
  CAPTION_KEY_CHANGE_KINDS,
  CAPTION_PROVIDERS,
  CAPTION_SOURCE_IDS as S,
} from "./captionSources.constants";
import type {
  CaptionProviderId,
  CaptionSourceId,
  CaptionSourcesModel,
  CaptionUsageDay,
} from "./captionSources.types";

/**
 * Sample policy for the admin mock. The backend's caption source endpoints (TL-208 plan, phase B)
 * replace this file; there is no contract to answer yet, so there are no handlers.
 */

/** Product names: data, the same in every language. */
export const CAPTION_SOURCE_NAMES: Record<CaptionSourceId, string> = {
  [S.YOUTUBE]: "YouTube",
  [S.DAMI]: "Dami Studio (Apify)",
  [S.SUPADATA]: "Supadata",
  [S.STREAMERS]: "Streamers (Apify)",
  [S.DEAPI]: "deAPI (Apify)",
};

export const CAPTION_PROVIDER_NAMES: Record<CaptionProviderId, string> = {
  [CAPTION_PROVIDERS.APIFY]: "Apify",
  [CAPTION_PROVIDERS.SUPADATA]: "Supadata",
};

export const SECOND_ADMIN = "Hoàng Yến";
export const CURRENT_ADMIN = "Thu Hà";

const DAMI_CALL_MICROS = 900;
const STREAMERS_CALL_MICROS = 4_000;
const FIRST_SAMPLE_DAY = 2;

/** Dami calls, Streamers calls, failures: one row a day, from 2 to 30 November 2026. */
const APIFY_CALLS: readonly (readonly [number, number, number])[] = [
  [18, 9, 1],
  [21, 14, 2],
  [24, 11, 1],
  [16, 17, 3],
  [22, 12, 1],
  [7, 3, 0],
  [5, 2, 1],
  [25, 15, 2],
  [28, 19, 2],
  [23, 22, 4],
  [31, 16, 1],
  [26, 20, 2],
  [9, 4, 0],
  [8, 5, 1],
  [30, 21, 3],
  [34, 26, 2],
  [29, 24, 2],
  [36, 18, 1],
  [32, 28, 4],
  [11, 6, 1],
  [10, 3, 0],
  [33, 25, 2],
  [38, 31, 3],
  [35, 22, 1],
  [41, 34, 5],
  [37, 29, 2],
  [12, 7, 1],
  [14, 6, 0],
  [40, 36, 3],
];
/** Calls, failures. The cap of 3 a day starts on the 27th; the key is refused from the 30th. */
const SUPADATA_CALLS: readonly (readonly [number, number])[] = [
  [6, 1],
  [7, 0],
  [5, 1],
  [8, 2],
  [6, 0],
  [2, 0],
  [1, 0],
  [7, 1],
  [8, 1],
  [6, 2],
  [8, 0],
  [7, 1],
  [3, 0],
  [2, 0],
  [8, 1],
  [8, 2],
  [7, 0],
  [6, 1],
  [8, 1],
  [3, 0],
  [2, 1],
  [7, 1],
  [8, 0],
  [6, 2],
  [8, 1],
  [3, 0],
  [3, 1],
  [2, 0],
  [2, 2],
];

function sampleDay(index: number): CaptionUsageDay["day"] {
  return `2026-11-${String(FIRST_SAMPLE_DAY + index).padStart(2, "0")}`;
}

export function createCaptionSourcesModel(): CaptionSourcesModel {
  return {
    version: 4,
    settings: [
      { id: S.YOUTUBE, enabled: true, dailyCostCapMicros: null, dailyCallCap: null },
      { id: S.SUPADATA, enabled: true, dailyCostCapMicros: null, dailyCallCap: 3 },
      { id: S.DAMI, enabled: true, dailyCostCapMicros: 160_000, dailyCallCap: null },
      { id: S.STREAMERS, enabled: true, dailyCostCapMicros: 160_000, dailyCallCap: null },
      { id: S.DEAPI, enabled: false, dailyCostCapMicros: 160_000, dailyCallCap: null },
    ],
    activity: [
      {
        id: S.YOUTUBE,
        restingUntil: "2026-12-01T09:30:00Z",
        calls: 42,
        successes: 31,
        costMicros: 0,
      },
      { id: S.SUPADATA, restingUntil: null, calls: 0, successes: 0, costMicros: 0 },
      { id: S.DAMI, restingUntil: null, calls: 26, successes: 24, costMicros: 21_600 },
      { id: S.STREAMERS, restingUntil: null, calls: 40, successes: 38, costMicros: 160_000 },
      { id: S.DEAPI, restingUntil: null, calls: 0, successes: 0, costMicros: 0 },
    ],
    keys: [
      {
        provider: CAPTION_PROVIDERS.APIFY,
        saved: { lastFour: "x7Qd", by: CURRENT_ADMIN, at: "2026-11-30T07:05:00Z" },
        isRejected: false,
      },
      {
        provider: CAPTION_PROVIDERS.SUPADATA,
        saved: { lastFour: "9fLm", by: SECOND_ADMIN, at: "2026-11-12T03:40:00Z" },
        isRejected: true,
      },
    ],
    pastUsage: {
      [CAPTION_PROVIDERS.APIFY]: APIFY_CALLS.map(([dami, streamers, failed], index) => ({
        day: sampleDay(index),
        calls: dami + streamers,
        successes: dami + streamers - failed,
        costMicros: dami * DAMI_CALL_MICROS + streamers * STREAMERS_CALL_MICROS,
      })),
      [CAPTION_PROVIDERS.SUPADATA]: SUPADATA_CALLS.map(([calls, failed], index) => ({
        day: sampleDay(index),
        calls,
        successes: calls - failed,
        costMicros: 0,
      })),
    },
    history: [
      {
        id: "change-3",
        at: "2026-11-30T07:20:00Z",
        author: SECOND_ADMIN,
        changes: [
          { kind: CAPTION_CHANGE_KINDS.LIMITED, sourceId: S.STREAMERS },
          { kind: CAPTION_CHANGE_KINDS.MOVED, sourceId: S.DAMI },
        ],
      },
      {
        id: "change-2",
        at: "2026-11-30T07:05:00Z",
        author: CURRENT_ADMIN,
        changes: [{ kind: CAPTION_KEY_CHANGE_KINDS.KEY_SAVED, provider: CAPTION_PROVIDERS.APIFY }],
      },
      {
        id: "change-1",
        at: "2026-11-27T02:05:00Z",
        author: CURRENT_ADMIN,
        changes: [
          { kind: CAPTION_CHANGE_KINDS.LIMITED, sourceId: S.SUPADATA },
          { kind: CAPTION_CHANGE_KINDS.MOVED, sourceId: S.SUPADATA },
        ],
      },
    ],
  };
}
