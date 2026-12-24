import type { IsoDateTime } from "@/shared/types/api.types";
import { viewerTimeZone } from "./viewerTimeZone";

function hasDigits(value: string | undefined, width: number): boolean {
  return value?.length === width && [...value].every((digit) => digit >= "0" && digit <= "9");
}

export function isDateOnly(value: string): boolean {
  const [year, month, day, extra] = value.split("-");
  return extra === undefined && hasDigits(year, 4) && hasDigits(month, 2) && hasDigits(day, 2);
}

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const WALL_CLOCK_MINUTE_LENGTH = 16;
const OFFSET_PAD = 2;
// Hour 24 is how some engines print midnight in a 24-hour clock.
const MIDNIGHT_AS_24 = 24;

/** Minutes the zone is ahead of UTC at an instant, from `Intl`, so summer time is included. */
function zoneOffsetMinutes(instant: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(instant));
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const hour = part("hour") % MIDNIGHT_AS_24;
  const asUtc = Date.UTC(part("year"), part("month") - 1, part("day"), hour, part("minute"), part("second"));
  return Math.round((asUtc - Math.floor(instant / 1000) * 1000) / MS_PER_MINUTE);
}

function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  const pad = (value: number) => String(value).padStart(OFFSET_PAD, "0");
  return `${sign}${pad(Math.floor(abs / MINUTES_PER_HOUR))}:${pad(abs % MINUTES_PER_HOUR)}`;
}

/**
 * Reads the date and time of a datetime-local input as a time in `timeZone` (the viewer's), and
 * returns it with that zone's offset at that moment.
 */
export function parseLocalWallClock(
  value: string,
  timeZone: string = viewerTimeZone(),
): IsoDateTime | undefined {
  const [date, time, extra] = value.split("T");
  if (!date || !time || extra !== undefined || !isDateOnly(date)) return undefined;

  const parts = time.split(":");
  if (parts.length < 2 || parts.length > 3 || !parts.every((part) => hasDigits(part, 2))) return undefined;
  const [hour, minute, second = "00"] = parts;

  // ISO date-only strings parse at UTC midnight. A different day means the parser rolled the date forward.
  if (
    new Date(date).getUTCDate() !== Number(date.slice(-2)) ||
    Number(hour) > 23 ||
    Number(minute) > 59 ||
    Number(second) > 59
  ) {
    throw new RangeError("Invalid calendar date or time.");
  }
  const wall = Date.parse(`${date}T${hour}:${minute}:${second}Z`);
  // The offset depends on the instant, which depends on the offset: settle it in two steps, so a
  // time near a summer-time change takes the offset in force at that moment.
  const first = zoneOffsetMinutes(wall, timeZone);
  const offset = zoneOffsetMinutes(wall - first * MS_PER_MINUTE, timeZone);
  return `${date}T${hour}:${minute}:${second}${formatOffset(offset)}`;
}

/** The date and time of an instant in `timeZone`, as a datetime-local input shows it (`YYYY-MM-DDTHH:mm`). */
export function toLocalWallClock(iso: string, timeZone: string = viewerTimeZone()): string | undefined {
  const instant = Date.parse(iso);
  if (!Number.isFinite(instant)) return undefined;
  const offset = zoneOffsetMinutes(instant, timeZone);
  return new Date(instant + offset * MS_PER_MINUTE).toISOString().slice(0, WALL_CLOCK_MINUTE_LENGTH);
}

const FRACTION_ZERO = ".000Z";

/** The UTC instant (ISO 8601 with `Z`, whole seconds) of a date and time typed in `timeZone`. */
export function localWallClockToUtc(
  value: string,
  timeZone: string = viewerTimeZone(),
): IsoDateTime | undefined {
  const local = parseLocalWallClock(value, timeZone);
  return local ? new Date(local).toISOString().replace(FRACTION_ZERO, "Z") : undefined;
}

/** The first instant of a calendar day in the viewer's time zone. */
export const startOfDay = (day: string): IsoDateTime | undefined => localWallClockToUtc(`${day}T00:00`);

/** The first instant after a calendar day, for a range that leaves its end out. */
export function startOfNextDay(day: string): IsoDateTime | undefined {
  const next = new Date(`${day}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return startOfDay(next.toISOString().slice(0, day.length));
}

/** The last instant of a calendar day, for a range that includes its end. */
export function endOfDay(day: string): IsoDateTime | undefined {
  const next = startOfNextDay(day);
  return next && new Date(Date.parse(next) - 1).toISOString();
}
