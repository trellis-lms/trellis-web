"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/entities/auth/auth.queries";
import { homeApi } from "./home.api";

export const homeKeys = {
  all: ["home"] as const,
  teacher: (userId: string) => [...homeKeys.all, userId, "teacher"] as const,
  learner: (userId: string) => [...homeKeys.all, userId, "learner"] as const,
};

/*
 * A home sums up many domains, so instead of every mutation of each of them knowing about it, it is
 * read again whenever it is opened.
 */
const ON_EVERY_VISIT = "always";

export function useTeacherHome(isEnabled = true) {
  const userId = useMe().data?.id ?? "";
  return useQuery({
    queryKey: homeKeys.teacher(userId),
    queryFn: ({ signal }) => homeApi.teacher(signal),
    enabled: isEnabled && Boolean(userId),
    refetchOnMount: ON_EVERY_VISIT,
  });
}

export function useLearnerHome(isEnabled = true) {
  const userId = useMe().data?.id ?? "";
  return useQuery({
    queryKey: homeKeys.learner(userId),
    queryFn: ({ signal }) => homeApi.learner(signal),
    enabled: isEnabled && Boolean(userId),
    refetchOnMount: ON_EVERY_VISIT,
  });
}

/** For an action taken on the home itself, such as joining a class from it. */
export function useInvalidateHome() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: homeKeys.all });
}

/** Like the above, but also drops a read still on its way, which a plain invalidation would keep. */
export function useRestartHome() {
  const queryClient = useQueryClient();
  return async () => {
    await queryClient.cancelQueries({ queryKey: homeKeys.all });
    await queryClient.invalidateQueries({ queryKey: homeKeys.all });
  };
}
