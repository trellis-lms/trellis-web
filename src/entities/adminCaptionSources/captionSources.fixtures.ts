import { CAPTION_CHANGE_KINDS, CAPTION_SOURCE_IDS as S } from "./captionSources.constants";
import type { CaptionSourceId, CaptionSourcesModel } from "./captionSources.types";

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

export const SECOND_ADMIN = "Hoàng Yến";
export const CURRENT_ADMIN = "Thu Hà";

export function createCaptionSourcesModel(): CaptionSourcesModel {
  return {
    version: 4,
    settings: [
      { id: S.YOUTUBE, enabled: true, dailyCostCapMicros: null, dailyCallCap: null },
      { id: S.SUPADATA, enabled: true, dailyCostCapMicros: null, dailyCallCap: 3 },
      { id: S.DAMI, enabled: false, dailyCostCapMicros: 160_000, dailyCallCap: null },
      { id: S.STREAMERS, enabled: true, dailyCostCapMicros: 160_000, dailyCallCap: null },
      { id: S.DEAPI, enabled: false, dailyCostCapMicros: 160_000, dailyCallCap: null },
    ],
    activity: [
      {
        id: S.YOUTUBE,
        hasKey: true,
        restingUntil: "2026-12-01T09:30:00Z",
        calls: 42,
        successes: 31,
        costMicros: 0,
      },
      { id: S.SUPADATA, hasKey: true, restingUntil: null, calls: 3, successes: 3, costMicros: 0 },
      { id: S.DAMI, hasKey: true, restingUntil: null, calls: 0, successes: 0, costMicros: 0 },
      { id: S.STREAMERS, hasKey: true, restingUntil: null, calls: 8, successes: 7, costMicros: 32_000 },
      { id: S.DEAPI, hasKey: false, restingUntil: null, calls: 0, successes: 0, costMicros: 0 },
    ],
    history: [
      {
        version: 4,
        at: "2026-11-30T07:20:00Z",
        author: SECOND_ADMIN,
        changes: [{ kind: CAPTION_CHANGE_KINDS.ENABLED, sourceId: S.STREAMERS }],
      },
      {
        version: 3,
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
