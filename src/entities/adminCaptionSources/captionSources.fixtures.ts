import {
  CAPTION_CHANGE_KINDS,
  CAPTION_KEY_CHANGE_KINDS,
  CAPTION_PROVIDERS,
  CAPTION_SOURCE_IDS as S,
} from "./captionSources.constants";
import type { CaptionProviderId, CaptionSourceId, CaptionSourcesModel } from "./captionSources.types";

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
      { id: S.DAMI, restingUntil: null, calls: 26, successes: 24, costMicros: 23_400 },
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
    history: [
      {
        id: "change-3",
        at: "2026-11-30T07:20:00Z",
        author: SECOND_ADMIN,
        changes: [
          { kind: CAPTION_CHANGE_KINDS.ENABLED, sourceId: S.DAMI },
          { kind: CAPTION_CHANGE_KINDS.ENABLED, sourceId: S.STREAMERS },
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
