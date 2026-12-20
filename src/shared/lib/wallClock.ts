import { APP_UTC_OFFSET } from "@/shared/constants/time";
import type { IsoDateTime } from "@/shared/types/api.types";

function hasDigits(value: string | undefined, width: number): boolean {
  return value?.length === width && [...value].every((digit) => digit >= "0" && digit <= "9");
}

export function isDateOnly(value: string): boolean {
  const [year, month, day, extra] = value.split("-");
  return extra === undefined && hasDigits(year, 4) && hasDigits(month, 2) && hasDigits(day, 2);
}

/** Recognizes the local date and time emitted by a datetime-local form input. */
export function parseAppWallClock(value: string): IsoDateTime | undefined {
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
  return `${date}T${hour}:${minute}:${second}${APP_UTC_OFFSET}`;
}

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const WALL_CLOCK_MINUTE_LENGTH = 16;

/** The app-zone date and time of an instant, as a datetime-local input shows it (`YYYY-MM-DDTHH:mm`). */
export function toAppWallClock(iso: string): string | undefined {
  const instant = Date.parse(iso);
  if (!Number.isFinite(instant)) return undefined;
  const sign = APP_UTC_OFFSET.startsWith("-") ? -1 : 1;
  const [hours = "0", minutes = "0"] = APP_UTC_OFFSET.slice(1).split(":");
  const offsetMinutes = sign * (Number(hours) * MINUTES_PER_HOUR + Number(minutes));
  return new Date(instant + offsetMinutes * MS_PER_MINUTE).toISOString().slice(0, WALL_CLOCK_MINUTE_LENGTH);
}

const FRACTION_ZERO = ".000Z";

/**
 * The UTC instant (ISO 8601 with `Z`, whole seconds) of a wall-clock value typed in the app zone.
 * Stored times are always UTC; the zone is kept beside them where the wall-clock meaning matters.
 */
export function appWallClockToUtc(value: string): IsoDateTime | undefined {
  const local = parseAppWallClock(value);
  return local ? new Date(local).toISOString().replace(FRACTION_ZERO, "Z") : undefined;
}
