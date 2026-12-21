import {
  CAPTION_CHANGE_KINDS,
  CAPTION_KEY_STATES,
  CAPTION_PROVIDERS,
  CAPTION_SOURCE_IDS,
  CAPTION_SOURCE_STATES as STATES,
  CAPTION_USAGE_METRICS,
  CAPTION_WARNINGS,
} from "./captionSources.constants";
import type {
  CaptionKeyState,
  CaptionPolicyChange,
  CaptionProviderId,
  CaptionProviderKey,
  CaptionSourceActivity,
  CaptionSourceId,
  CaptionSourceSetting,
  CaptionSourceState,
  CaptionSourcesModel,
  CaptionUsage,
  CaptionUsageDay,
  CaptionUsageMetric,
  CaptionUsagePeriod,
  CaptionWarning,
  MoveDirection,
} from "./captionSources.types";

/** Null: YouTube is read directly and needs no account. */
const SOURCE_PROVIDERS: Record<CaptionSourceId, CaptionProviderId | null> = {
  [CAPTION_SOURCE_IDS.YOUTUBE]: null,
  [CAPTION_SOURCE_IDS.DAMI]: CAPTION_PROVIDERS.APIFY,
  [CAPTION_SOURCE_IDS.SUPADATA]: CAPTION_PROVIDERS.SUPADATA,
  [CAPTION_SOURCE_IDS.STREAMERS]: CAPTION_PROVIDERS.APIFY,
  [CAPTION_SOURCE_IDS.DEAPI]: CAPTION_PROVIDERS.APIFY,
};

export function sourcesOfProvider(
  settings: readonly CaptionSourceSetting[],
  provider: CaptionProviderId,
): CaptionSourceSetting[] {
  return settings.filter((setting) => SOURCE_PROVIDERS[setting.id] === provider);
}

export function captionKeyState(key: CaptionProviderKey | undefined): CaptionKeyState {
  if (!key?.saved) return CAPTION_KEY_STATES.MISSING;
  return key.isRejected ? CAPTION_KEY_STATES.REJECTED : CAPTION_KEY_STATES.SAVED;
}

/** The state of the key a source depends on; a source without an account is never short of one. */
export function sourceKeyState(id: CaptionSourceId, keys: readonly CaptionProviderKey[]): CaptionKeyState {
  const provider = SOURCE_PROVIDERS[id];
  if (!provider) return CAPTION_KEY_STATES.SAVED;
  return captionKeyState(keys.find((key) => key.provider === provider));
}

/** Off wins over every other reason: the admin chose it, so nothing else needs attention. */
export function captionSourceState(
  setting: CaptionSourceSetting,
  activity: CaptionSourceActivity,
  keyState: CaptionKeyState,
  now: string,
): CaptionSourceState {
  if (!setting.enabled) return STATES.OFF;
  if (keyState === CAPTION_KEY_STATES.MISSING) return STATES.NO_KEY;
  if (keyState === CAPTION_KEY_STATES.REJECTED) return STATES.KEY_REJECTED;
  if (setting.dailyCallCap !== null && activity.calls >= setting.dailyCallCap) return STATES.CAPPED;
  if (setting.dailyCostCapMicros !== null && activity.costMicros >= setting.dailyCostCapMicros)
    return STATES.CAPPED;
  if (activity.restingUntil && Date.parse(activity.restingUntil) > Date.parse(now)) return STATES.RESTING;
  return STATES.ACTIVE;
}

export function captionWarnings(
  settings: readonly CaptionSourceSetting[],
  keys: readonly CaptionProviderKey[],
): CaptionWarning[] {
  const on = settings.filter((setting) => setting.enabled);
  if (!on.length) return [CAPTION_WARNINGS.ALL_OFF];
  const states = new Set(on.map((setting) => sourceKeyState(setting.id, keys)));
  const warnings: CaptionWarning[] = [];
  if (states.has(CAPTION_KEY_STATES.MISSING)) warnings.push(CAPTION_WARNINGS.MISSING_KEY);
  if (states.has(CAPTION_KEY_STATES.REJECTED)) warnings.push(CAPTION_WARNINGS.REJECTED_KEY);
  return warnings;
}

/** Share of today's calls that returned captions, or null when there were none. */
export function captionSuccessRate(activity: CaptionUsage): number | null {
  return activity.calls ? activity.successes / activity.calls : null;
}

export const CAPTION_PROVIDER_METRICS: Record<CaptionProviderId, CaptionUsageMetric> = {
  [CAPTION_PROVIDERS.APIFY]: CAPTION_USAGE_METRICS.COST,
  [CAPTION_PROVIDERS.SUPADATA]: CAPTION_USAGE_METRICS.CALLS,
};

export function totalCaptionUsage(items: readonly CaptionUsage[]): CaptionUsage {
  return items.reduce<CaptionUsage>(
    (sum, item) => ({
      calls: sum.calls + item.calls,
      successes: sum.successes + item.successes,
      costMicros: sum.costMicros + item.costMicros,
    }),
    { calls: 0, successes: 0, costMicros: 0 },
  );
}

/** An account's last days, oldest first. Today is added up from its sources, so both always agree. */
export function providerUsage(
  model: CaptionSourcesModel,
  provider: CaptionProviderId,
  period: CaptionUsagePeriod,
  today: string,
): CaptionUsageDay[] {
  const ids = new Set(sourcesOfProvider(model.settings, provider).map((setting) => setting.id));
  const spentToday = totalCaptionUsage(model.activity.filter((item) => ids.has(item.id)));
  return [...model.pastUsage[provider], { day: today, ...spentToday }].slice(-period);
}

export function moveCaptionSource(
  settings: readonly CaptionSourceSetting[],
  index: number,
  direction: MoveDirection,
): CaptionSourceSetting[] {
  const next = [...settings];
  const moved = next[index];
  const other = next[index + direction];
  if (!moved || !other) return next;
  next[index] = other;
  next[index + direction] = moved;
  return next;
}

export function captionChanges(
  before: readonly CaptionSourceSetting[],
  after: readonly CaptionSourceSetting[],
): CaptionPolicyChange[] {
  return after.flatMap((setting, index) => {
    const previousIndex = before.findIndex((item) => item.id === setting.id);
    const previous = before[previousIndex];
    if (!previous) return [];
    const changes: CaptionPolicyChange[] = [];
    if (previous.enabled !== setting.enabled)
      changes.push({
        kind: setting.enabled ? CAPTION_CHANGE_KINDS.ENABLED : CAPTION_CHANGE_KINDS.DISABLED,
        sourceId: setting.id,
      });
    if (
      previous.dailyCallCap !== setting.dailyCallCap ||
      previous.dailyCostCapMicros !== setting.dailyCostCapMicros
    )
      changes.push({ kind: CAPTION_CHANGE_KINDS.LIMITED, sourceId: setting.id });
    // Moving one source up pushes another down; only the one that rose is the admin's change.
    if (index < previousIndex) changes.push({ kind: CAPTION_CHANGE_KINDS.MOVED, sourceId: setting.id });
    return changes;
  });
}
