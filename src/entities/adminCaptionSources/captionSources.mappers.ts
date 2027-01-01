import {
  CAPTION_CHANGE_KINDS,
  CAPTION_KEY_CHANGE_KINDS,
  CAPTION_PROVIDER_CODES,
  CAPTION_SOURCE_CODES,
} from "./captionSources.constants";
import type {
  CaptionChange,
  CaptionHistoryPage,
  CaptionProviderId,
  CaptionSourceId,
  CaptionSourceSetting,
  CaptionSourcesModel,
  CaptionUsageSeries,
  Schemas,
} from "./captionSources.types";

function idOf<Id extends string>(codes: Record<Id, string>, code: string): Id {
  const id = (Object.keys(codes) as Id[]).find((key) => codes[key] === code);
  if (!id) throw new Error(`Unknown caption code ${code}`);
  return id;
}

export const toSourceId = (code: string): CaptionSourceId => idOf(CAPTION_SOURCE_CODES, code);
export const toProviderId = (code: string): CaptionProviderId => idOf(CAPTION_PROVIDER_CODES, code);

export function toCaptionSourcesModel(view: Schemas["CaptionSourcesView"]): CaptionSourcesModel {
  const today = new Map(view.today.map((item) => [item.source, item]));
  const periods = new Map(view.periods.map((item) => [item.source, item]));
  const noCalls = { calls: 0, successes: 0, costMicros: 0 };
  return {
    version: view.version,
    todayResetsAt: view.todayResetsAt,
    dailyRequestsPerUser: view.dailyRequestsPerUser,
    settings: view.sources.map((source) => ({
      id: toSourceId(source.source),
      // An unbuilt source reads as off, so a save never sends it back as on.
      enabled: source.enabled && source.available,
      dailyCostCapMicros: source.dailyCostCapMicros ?? null,
      dailyCallCap: source.dailyCallCap ?? null,
    })),
    activity: view.sources.map((source) => ({
      id: toSourceId(source.source),
      isAvailable: source.available,
      restingUntil: source.restingUntil ?? null,
      calls: today.get(source.source)?.calls ?? 0,
      settled: today.get(source.source)?.settled ?? 0,
      successes: today.get(source.source)?.successes ?? 0,
      costMicros: today.get(source.source)?.costMicros ?? 0,
      last7Days: periods.get(source.source)?.last7Days ?? noCalls,
      last30Days: periods.get(source.source)?.last30Days ?? noCalls,
    })),
    keys: view.keys.map((key) => ({
      provider: toProviderId(key.provider),
      saved:
        key.lastFour && key.savedAt
          ? { lastFour: key.lastFour, by: key.savedBy ?? null, at: key.savedAt }
          : null,
      isRejected: key.rejected,
    })),
  };
}

export function toCaptionSourceItem(setting: CaptionSourceSetting): Schemas["CaptionSourceItem"] {
  return {
    source: CAPTION_SOURCE_CODES[setting.id],
    enabled: setting.enabled,
    dailyCostCapMicros: setting.dailyCostCapMicros ?? undefined,
    dailyCallCap: setting.dailyCallCap ?? undefined,
  };
}

const POLICY_KINDS = {
  ENABLED: CAPTION_CHANGE_KINDS.ENABLED,
  DISABLED: CAPTION_CHANGE_KINDS.DISABLED,
  MOVED: CAPTION_CHANGE_KINDS.MOVED,
  LIMITED: CAPTION_CHANGE_KINDS.LIMITED,
} as const;

function toCaptionChange(change: Schemas["CaptionChangeView"]): CaptionChange[] {
  if (change.kind === "KEY_SAVED" || change.kind === "KEY_REMOVED") {
    const kind =
      change.kind === "KEY_SAVED" ? CAPTION_KEY_CHANGE_KINDS.KEY_SAVED : CAPTION_KEY_CHANGE_KINDS.KEY_REMOVED;
    return change.provider ? [{ kind, provider: toProviderId(change.provider) }] : [];
  }
  if (change.kind === "REQUEST_LIMIT") return [{ kind: CAPTION_CHANGE_KINDS.REQUEST_LIMIT }];
  return change.source ? [{ kind: POLICY_KINDS[change.kind], sourceId: toSourceId(change.source) }] : [];
}

export function toCaptionHistoryPage(page: Schemas["CaptionChangePage"]): CaptionHistoryPage {
  return {
    entries: page.items.map((entry) => ({
      id: entry.id,
      at: entry.at,
      author: entry.author ?? null,
      changes: entry.changes.flatMap(toCaptionChange),
    })),
    nextCursor: page.hasNext ? page.nextCursor : undefined,
  };
}

export function toCaptionUsageSeries(views: Schemas["CaptionProviderUsageView"][]): CaptionUsageSeries[] {
  return views.map((view) => ({ provider: toProviderId(view.provider), days: view.days }));
}
