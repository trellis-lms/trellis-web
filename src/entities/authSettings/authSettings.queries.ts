"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { appConfigKeys } from "@/entities/appConfig/appConfig.queries";
import { authSettingsApi, type AuthMethodSettingsUpdate } from "./authSettings.api";

export const authSettingsKeys = {
  all: ["authSettings"] as const,
};

export function useAuthMethodSettings(enabled: boolean) {
  return useQuery({
    queryKey: authSettingsKeys.all,
    queryFn: ({ signal }) => authSettingsApi.get(signal),
    enabled,
  });
}

export function useUpdateAuthMethodSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: AuthMethodSettingsUpdate) => authSettingsApi.update(body),
    onSuccess: (settings) => {
      queryClient.setQueryData(authSettingsKeys.all, settings);
      // The public app config carries the same toggles, so the login screen must refetch it.
      void queryClient.invalidateQueries({ queryKey: appConfigKeys.all });
    },
  });
}
