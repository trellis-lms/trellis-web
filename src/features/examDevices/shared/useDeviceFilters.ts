"use client";

import { DEVICE_EVENT_KINDS, DEVICE_QUERY, DEVICE_VIEWS } from "@/entities/examDevices/examDevices.constants";
import type { DeviceFilters } from "@/entities/examDevices/examDevices.types";
import { useUrlFilters } from "@/shared/hooks/useUrlFilters";
import { isDateOnly } from "@/shared/lib/wallClock";

/** The open list and its filters, kept in the address. */
export function useDeviceFilters(roundId?: string) {
  const { params, write } = useUrlFilters(DEVICE_QUERY);
  const read = (name: string) => params.get(name)?.trim() || undefined;
  const day = (name: string) => {
    const value = read(name);
    return value && isDateOnly(value) ? value : undefined;
  };
  const view = read(DEVICE_QUERY.VIEW) === DEVICE_VIEWS.EVENTS ? DEVICE_VIEWS.EVENTS : DEVICE_VIEWS.LOCKS;
  const isEvents = view === DEVICE_VIEWS.EVENTS;
  const filters: DeviceFilters = {
    roundId,
    round: roundId ? undefined : read(DEVICE_QUERY.ROUND),
    person: read(DEVICE_QUERY.PERSON),
    kind: isEvents
      ? Object.values(DEVICE_EVENT_KINDS).find((kind) => kind === read(DEVICE_QUERY.KIND))
      : undefined,
    from: isEvents ? day(DEVICE_QUERY.FROM) : undefined,
    to: isEvents ? day(DEVICE_QUERY.TO) : undefined,
  };
  const chosen = [filters.round, filters.person, filters.kind, filters.from, filters.to].filter(Boolean);

  return {
    view,
    filters,
    count: chosen.length,
    write,
    clear: () =>
      write({
        [DEVICE_QUERY.ROUND]: undefined,
        [DEVICE_QUERY.PERSON]: undefined,
        [DEVICE_QUERY.KIND]: undefined,
        [DEVICE_QUERY.FROM]: undefined,
        [DEVICE_QUERY.TO]: undefined,
      }),
  };
}
