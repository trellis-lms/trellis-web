"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { appConfigKeys } from "@/entities/appConfig/appConfig.queries";
import { mailSettingsApi } from "./mailSettings.api";
import type { MailSettingsRequest } from "./mailSettings.types";

export const mailSettingsKeys = { all: ["mail-settings"] as const };

export function useMailSettings() {
  return useQuery({
    queryKey: mailSettingsKeys.all,
    queryFn: ({ signal }) => mailSettingsApi.read(signal),
  });
}

export function useSaveMailSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, version }: { body: MailSettingsRequest; version: number }) =>
      mailSettingsApi.save(body, version),
    // The notices that say mail is missing read app-config, so it is read again.
    onSuccess: (saved) => {
      queryClient.setQueryData(mailSettingsKeys.all, saved);
      return queryClient.invalidateQueries({ queryKey: appConfigKeys.all });
    },
    onError: () => queryClient.invalidateQueries({ queryKey: mailSettingsKeys.all }),
  });
}

export function useTestMailSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: MailSettingsRequest) => mailSettingsApi.test(body),
    // The last test of the saved setting is part of what the page shows.
    onSettled: () => queryClient.invalidateQueries({ queryKey: mailSettingsKeys.all }),
  });
}
