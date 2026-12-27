import { get } from "@/shared/api/http";
import { startOfDay, startOfNextDay } from "@/shared/lib/wallClock";
import { withoutNulls } from "@/shared/lib/withoutNulls";
import { DEVICE_PAGE_SIZE, EXAM_DEVICES_API as API } from "./examDevices.constants";
import type { DeviceEventPage, DeviceFilters, ExamLockPage } from "./examDevices.types";

export const examDevicesApi = {
  locks: ({ roundId, round, person }: DeviceFilters, after?: string, signal?: AbortSignal) =>
    get<ExamLockPage>(API.LOCKS, {
      params: { roundId, round, person, first: DEVICE_PAGE_SIZE, after },
      signal,
    }).then(withoutNulls),
  events: ({ roundId, round, person, kind, from, to }: DeviceFilters, after?: string, signal?: AbortSignal) =>
    get<DeviceEventPage>(API.EVENTS, {
      params: {
        roundId,
        round,
        person,
        kind,
        from: from ? startOfDay(from) : undefined,
        // The backend excludes `to`, so the last chosen day ends where the next one starts.
        to: to ? startOfNextDay(to) : undefined,
        first: DEVICE_PAGE_SIZE,
        after,
      },
      signal,
    }).then(withoutNulls),
};
