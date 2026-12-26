import type { ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { localWallClockToUtc, toLocalWallClock } from "@/shared/lib/wallClock";

/** A date field shows and edits the app's wall clock; what is kept and sent is the UTC instant. */
export const toInput = (value: string) => toLocalWallClock(value) as ISODateTimeString | undefined;
export const fromInput = (value: string | null | undefined) =>
  value ? (localWallClockToUtc(value) ?? "") : "";
