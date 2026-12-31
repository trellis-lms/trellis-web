import { formatClock } from "@/features/learning/shared/learning.format";

const MS_PER_SECOND = 1000;

/** `191000` -> `3:11`. Timestamps are read as digits, so they stay outside i18n. */
export function formatMs(milliseconds: number): string {
  return formatClock(Math.max(0, Math.floor(milliseconds / MS_PER_SECOND)));
}
