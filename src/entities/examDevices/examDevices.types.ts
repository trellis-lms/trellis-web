import type { components } from "@/shared/api/generated/openapi";

type Schemas = components["schemas"];

export type DeviceEvent = Schemas["DeviceEventView"];
export type ExamLock = Schemas["ExamLockView"];
export type DeviceEventPage = Schemas["DeviceEventPage"];
export type ExamLockPage = Schemas["ExamLockPage"];
export type DeviceEventKind = DeviceEvent["kind"];
export type ExamLockState = ExamLock["state"];

/** Days are `YYYY-MM-DD` in the viewer's zone; a list without a kind or a date ignores them. */
export type DeviceFilters = {
  roundId?: string | undefined;
  round?: string | undefined;
  person?: string | undefined;
  kind?: DeviceEventKind | undefined;
  from?: string | undefined;
  to?: string | undefined;
};
