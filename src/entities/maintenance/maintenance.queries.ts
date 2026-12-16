"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { configureMaintenanceSignal } from "@/shared/api/http";
import { getQueryClient } from "@/shared/api/queryClient";
import { maintenanceApi } from "./maintenance.api";
import { MAINTENANCE_POLL_MS, MAINTENANCE_STALE_MS } from "./maintenance.constants";
import type { MaintenanceUpdate, MaintenanceView } from "./maintenance.types";

export const maintenanceKeys = { all: ["maintenance"] as const };

// Side effect on import, like `auth.session.ts`: any request the backend refuses with
// MAINTENANCE_MODE makes the gate look again right away instead of waiting for the next poll.
configureMaintenanceSignal(() => {
  void getQueryClient().invalidateQueries({ queryKey: maintenanceKeys.all });
});

export function useMaintenance(initialData?: MaintenanceView) {
  return useQuery({
    queryKey: maintenanceKeys.all,
    queryFn: ({ signal }) => maintenanceApi.get(signal),
    // The server read, so the first paint already shows the right screen; polling takes over from there.
    initialData,
    // Epoch 0 makes it stale at once: the server copy may be a few seconds old, so the browser confirms it on mount.
    initialDataUpdatedAt: 0,
    refetchInterval: MAINTENANCE_POLL_MS,
    refetchOnWindowFocus: true,
    staleTime: MAINTENANCE_STALE_MS,
    // The gate fails open when the state cannot be read; retrying would only delay every page load.
    retry: false,
  });
}

export function useUpdateMaintenance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: MaintenanceUpdate) => maintenanceApi.update(body),
    // A stale version also lands here (onSettled), so the form learns what changed underneath it.
    onSettled: () => queryClient.invalidateQueries({ queryKey: maintenanceKeys.all }),
  });
}
