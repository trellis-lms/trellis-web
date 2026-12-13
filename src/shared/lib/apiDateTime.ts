import type { IsoDateTime } from "@/shared/types/api.types";
import { parseAppWallClock } from "./wallClock";

export function toApiDateTime(value: Date | string): IsoDateTime {
  if (value instanceof Date) return value.toISOString();

  const instant = parseAppWallClock(value);
  if (instant === undefined) throw new RangeError("Expected a local date and time without an offset.");
  return instant;
}
