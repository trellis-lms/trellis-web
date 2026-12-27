import type { Locale } from "@/i18n/routing";
import { UTC_TIME_ZONE } from "@/shared/lib/timeZone";

const NOON_UTC_HOUR = 12;

/** A `YYYY-MM-DD` study day written in the locale. The day is a calendar date, so it is read at noon UTC and shown in UTC. */
export function formatDayKey(day: string, locale: Locale, options: Intl.DateTimeFormatOptions): string {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: UTC_TIME_ZONE }).format(
    new Date(Date.UTC(year, month - 1, date, NOON_UTC_HOUR)),
  );
}

/**
 * Only the day-of-month number of a study day, in the locale's digits. Chinese adds "日" to a
 * formatted day, which does not fit under a narrow chart bar on a phone.
 */
export function formatDayOfMonth(day: string, locale: Locale): string {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  const parts = new Intl.DateTimeFormat(locale, { day: "numeric", timeZone: UTC_TIME_ZONE }).formatToParts(
    new Date(Date.UTC(year, month - 1, date, NOON_UTC_HOUR)),
  );
  return parts.find((part) => part.type === "day")?.value ?? String(date);
}
