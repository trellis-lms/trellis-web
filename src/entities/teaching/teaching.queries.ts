"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authKeys } from "@/entities/auth/auth.queries";
import { teachingApi } from "./teaching.api";

export const teachingKeys = {
  mine: ["teaching", "mine"] as const,
};

export function useMyTeaching(enabled: boolean) {
  return useQuery({
    queryKey: teachingKeys.mine,
    queryFn: ({ signal }) => teachingApi.mine(signal),
    enabled,
  });
}

export function useStartTeaching() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => teachingApi.start(),
    // The new permissions come with the user: wait for them, or the teaching screens refuse entry.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.me() }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: teachingKeys.mine }),
  });
}
