import {
  CAPTION_CHANGE_KINDS,
  CAPTION_SOURCE_STATES as STATES,
  CAPTION_WARNINGS,
} from "./captionSources.constants";
import type {
  CaptionChange,
  CaptionSourceActivity,
  CaptionSourceSetting,
  CaptionSourceState,
  CaptionWarning,
  MoveDirection,
} from "./captionSources.types";

/** Off wins over every other reason: the admin chose it, so nothing else needs attention. */
export function captionSourceState(
  setting: CaptionSourceSetting,
  activity: CaptionSourceActivity,
  now: string,
): CaptionSourceState {
  if (!setting.enabled) return STATES.OFF;
  if (!activity.hasKey) return STATES.NO_KEY;
  if (setting.dailyCallCap !== null && activity.calls >= setting.dailyCallCap) return STATES.CAPPED;
  if (setting.dailyCostCapMicros !== null && activity.costMicros >= setting.dailyCostCapMicros)
    return STATES.CAPPED;
  if (activity.restingUntil && Date.parse(activity.restingUntil) > Date.parse(now)) return STATES.RESTING;
  return STATES.ACTIVE;
}

export function captionWarnings(
  settings: readonly CaptionSourceSetting[],
  activity: readonly CaptionSourceActivity[],
): CaptionWarning[] {
  const on = settings.filter((setting) => setting.enabled);
  if (!on.length) return [CAPTION_WARNINGS.ALL_OFF];
  const missing = on.some((setting) => !activity.find((item) => item.id === setting.id)?.hasKey);
  return missing ? [CAPTION_WARNINGS.MISSING_KEY] : [];
}

/** Share of today's calls that returned captions, or null when there were none. */
export function captionSuccessRate(activity: CaptionSourceActivity): number | null {
  return activity.calls ? activity.successes / activity.calls : null;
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
): CaptionChange[] {
  return after.flatMap((setting, index) => {
    const previousIndex = before.findIndex((item) => item.id === setting.id);
    const previous = before[previousIndex];
    if (!previous) return [];
    const changes: CaptionChange[] = [];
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
