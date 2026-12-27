"use client";

import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { examRoundsKeys } from "@/entities/examRounds/examRounds.queries";
import { examDevicesApi } from "./examDevices.api";
import type { DeviceFilters } from "./examDevices.types";

/** Under the rounds' key: a recovery, a restriction or a closed round all change these lists. */
export const examDevicesKeys = {
  all: [...examRoundsKeys.all, "devices"] as const,
  locks: (filters: DeviceFilters) => [...examDevicesKeys.all, "locks", filters] as const,
  events: (filters: DeviceFilters) => [...examDevicesKeys.all, "events", filters] as const,
};

const nextCursor = (page: { hasNext?: boolean | undefined; nextCursor?: string | undefined }) =>
  page.hasNext ? page.nextCursor : undefined;

// Papers start and end elsewhere, so a list is read again whenever it is opened.
const LIST_OPTIONS = {
  initialPageParam: undefined as string | undefined,
  placeholderData: keepPreviousData,
  staleTime: 0,
} as const;

export function useExamLocks(filters: DeviceFilters, enabled: boolean) {
  return useInfiniteQuery({
    ...LIST_OPTIONS,
    getNextPageParam: nextCursor,
    queryKey: examDevicesKeys.locks(filters),
    queryFn: ({ signal, pageParam }) => examDevicesApi.locks(filters, pageParam, signal),
    enabled,
  });
}

export function useDeviceEvents(filters: DeviceFilters, enabled: boolean) {
  return useInfiniteQuery({
    ...LIST_OPTIONS,
    getNextPageParam: nextCursor,
    queryKey: examDevicesKeys.events(filters),
    queryFn: ({ signal, pageParam }) => examDevicesApi.events(filters, pageParam, signal),
    enabled,
  });
}
