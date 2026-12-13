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
