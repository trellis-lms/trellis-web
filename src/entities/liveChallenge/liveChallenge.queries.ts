"use client";

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { liveChallengeApi } from "./liveChallenge.api";
import type { CreateLiveChallengeBody } from "./liveChallenge.api.types";

export const liveChallengeKeys = {
  all: ["liveChallenge"] as const,
  ofClass: (classId: string) => [...liveChallengeKeys.all, "ofClass", classId] as const,
  one: (id: string) => [...liveChallengeKeys.all, "one", id] as const,
  mineOfClass: (classId: string) => [...liveChallengeKeys.all, "mineOfClass", classId] as const,
  mine: (id: string) => [...liveChallengeKeys.all, "mine", id] as const,
};

const nextCursor = (page: { hasNext?: boolean; nextCursor?: string }) =>
  page.hasNext ? page.nextCursor : undefined;

/** How often a student's class page looks for a room that has just opened. */
const ROOM_CHECK_MS = 10_000;

export function useClassChallenges(classId: string) {
  return useInfiniteQuery({
    queryKey: liveChallengeKeys.ofClass(classId),
    queryFn: ({ signal, pageParam }) => liveChallengeApi.ofClass(classId, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
  });
}

/** A student waits on the class page for the teacher to open the room, so it looks again by itself. */
export function useMyClassChallenges(classId: string) {
  return useInfiniteQuery({
    queryKey: liveChallengeKeys.mineOfClass(classId),
    queryFn: ({ signal, pageParam }) => liveChallengeApi.mineOfClass(classId, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    refetchInterval: ROOM_CHECK_MS,
  });
}

export function useLiveChallenge(id: string) {
  return useQuery({
    queryKey: liveChallengeKeys.one(id),
    queryFn: ({ signal }) => liveChallengeApi.one(id, signal),
  });
}

export function useMyLiveChallenge(id: string) {
  return useQuery({
    queryKey: liveChallengeKeys.mine(id),
    queryFn: ({ signal }) => liveChallengeApi.mine(id, signal),
  });
}

export function useCreateLiveChallenge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, key }: { body: CreateLiveChallengeBody; key: string }) =>
      liveChallengeApi.create(body, key),
    onSettled: () => queryClient.invalidateQueries({ queryKey: liveChallengeKeys.all }),
  });
}
