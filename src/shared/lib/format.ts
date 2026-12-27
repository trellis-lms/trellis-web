import { INTL_LOCALES, type Locale } from "@/i18n/routing";
import { isDateOnly, parseLocalWallClock } from "./wallClock";
import { UTC_TIME_ZONE, viewerTimeZone } from "./timeZone";
import type { IsoDateTime } from "@/shared/types/api.types";

/**
 * Presentation-only formatting through `Intl`, keyed by the UI locale. No domain knowledge.
 * Pass the locale from `useLocale()` / `getLocale()`; never hardcode one. Times are shown in the
 * viewer's zone (`viewerTimeZone`); pass a zone only to show one on purpose.
 */

export const DATE_STYLES = {
  SHORT: "short",
  MEDIUM: "medium",
  LONG: "long",
} as const;
export type DateStyle = (typeof DATE_STYLES)[keyof typeof DATE_STYLES];

const MS_PER_SECOND = 1000;
/** Thresholds for picking the unit in `formatRelativeTime`, largest first. */
const RELATIVE_UNITS: readonly { unit: Intl.RelativeTimeFormatUnit; seconds: number }[] = [
  { unit: "year", seconds: 365 * 24 * 3600 },
  { unit: "month", seconds: 30 * 24 * 3600 },
  { unit: "week", seconds: 7 * 24 * 3600 },
  { unit: "day", seconds: 24 * 3600 },
  { unit: "hour", seconds: 3600 },
  { unit: "minute", seconds: 60 },
  { unit: "second", seconds: 1 },
];

// en-CA prints year-month-day, which sorts and compares as plain text.
const DAY_KEY_LOCALE = "en-CA";

const intlLocale = (locale: Locale): string => INTL_LOCALES[locale];

export function formatDate(
  iso: IsoDateTime,
  locale: Locale,
  style: DateStyle | Intl.DateTimeFormatOptions = DATE_STYLES.MEDIUM,
  timeZone: string = viewerTimeZone(),
): string {
  const options = typeof style === "string" ? { dateStyle: style } : style;
  const instant = parseLocalWallClock(iso) ?? iso;
  return new Intl.DateTimeFormat(intlLocale(locale), {
    ...options,
    timeZone: isDateOnly(iso) ? UTC_TIME_ZONE : timeZone,
  }).format(new Date(instant));
}

export function formatDateTime(
  iso: IsoDateTime,
  locale: Locale,
  style: DateStyle = DATE_STYLES.MEDIUM,
  timeZone: string = viewerTimeZone(),
): string {
  return formatDate(iso, locale, { dateStyle: style, timeStyle: DATE_STYLES.SHORT }, timeZone);
}

/** Like `formatDateTime`, with the seconds: for a record where a gap of a few seconds matters. */
export function formatDateTimeSeconds(
  iso: IsoDateTime,
  locale: Locale,
  style: DateStyle = DATE_STYLES.MEDIUM,
  timeZone: string = viewerTimeZone(),
): string {
  return formatDate(iso, locale, { dateStyle: style, timeStyle: DATE_STYLES.MEDIUM }, timeZone);
}

/**
 * `YYYY-MM-DD` of an instant in the viewer's zone, for grouping or comparing "same day". Not for display; use `formatDate`.
 */
export function dayKey(iso: IsoDateTime, timeZone: string = viewerTimeZone()): string {
  return new Intl.DateTimeFormat(DAY_KEY_LOCALE, {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function formatTime(iso: IsoDateTime, locale: Locale, timeZone: string = viewerTimeZone()): string {
  return formatDate(iso, locale, { timeStyle: DATE_STYLES.SHORT }, timeZone);
}

const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const CLOCK_PAD = 2;

/** `m:ss`, or `h:mm:ss` from an hour up: the face of a countdown. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);
  const pad = (value: number) => String(value).padStart(CLOCK_PAD, "0");
  const rest = pad(seconds % SECONDS_PER_MINUTE);
  return minutes >= MINUTES_PER_HOUR
    ? `${Math.floor(minutes / MINUTES_PER_HOUR)}:${pad(minutes % MINUTES_PER_HOUR)}:${rest}`
    : `${minutes}:${rest}`;
}

/** "3 days ago", "in 2 hours". `now` is injectable so callers rendering on the server stay deterministic. */
export function formatRelativeTime(iso: IsoDateTime, locale: Locale, now: Date = new Date()): string {
  const diffSeconds = Math.round((new Date(iso).getTime() - now.getTime()) / MS_PER_SECOND);
  const format = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: "auto" });
  const match =
    RELATIVE_UNITS.find(({ seconds }) => Math.abs(diffSeconds) >= seconds) ??
    RELATIVE_UNITS[RELATIVE_UNITS.length - 1];
  const { unit, seconds } = match ?? { unit: "second", seconds: 1 };
  return format.format(Math.round(diffSeconds / seconds), unit);
}

/**
 * For something that already happened. An event can be stamped a little after `now` (a skewed clock, or
 * the sample's still class clock against a running attempt clock) and must not read as "in 33 seconds".
 */
export function formatTimeAgo(iso: IsoDateTime, locale: Locale, now: Date = new Date()): string {
  return formatRelativeTime(iso, locale, new Date(Math.max(now.getTime(), new Date(iso).getTime())));
}

/** Joins names the way the language does: "A, B and C", "A, B và C", "A、B和C". */
export function formatList(items: readonly string[], locale: Locale): string {
  return new Intl.ListFormat(intlLocale(locale), { type: "conjunction" }).format(items);
}

export function formatNumber(value: number, locale: Locale, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(intlLocale(locale), options).format(value);
}

/** 1.2K, 3.4M (or the locale's own compact form, e.g. 1,2 N in Vietnamese). */
export function formatCompactNumber(value: number, locale: Locale): string {
  return formatNumber(value, locale, { notation: "compact", maximumFractionDigits: 1 });
}

/** `en` -> "Tiếng Anh" in the reader's language; a code the browser cannot name is shown as it is. */
export function formatLanguage(code: string, locale: Locale): string {
  try {
    const name = new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
    return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
  } catch {
    return code;
  }
}
