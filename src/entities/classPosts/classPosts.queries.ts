"use client";

import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { classPostsApi } from "./classPosts.api";

export const classPostsKeys = {
  all: ["classPosts"] as const,
  ofClass: (classId: string) => [...classPostsKeys.all, "ofClass", classId] as const,
  mineOfClass: (classId: string) => [...classPostsKeys.all, "mineOfClass", classId] as const,
  mine: (id: string) => [...classPostsKeys.all, "mine", id] as const,
};

const nextCursor = (page: { hasNext?: boolean; nextCursor?: string }) =>
  page.hasNext ? page.nextCursor : undefined;

/** Pinned posts first, then the newest; the teacher's drafts are among them. */
export function useClassPosts(classId: string) {
  return useInfiniteQuery({
    queryKey: classPostsKeys.ofClass(classId),
    queryFn: ({ signal, pageParam }) => classPostsApi.ofClass(classId, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
  });
}

export function useMyClassPosts(classId: string) {
  return useInfiniteQuery({
    queryKey: classPostsKeys.mineOfClass(classId),
    queryFn: ({ signal, pageParam }) => classPostsApi.mineOfClass(classId, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
  });
}

export function useMyClassPost(id: string) {
  return useQuery({
    queryKey: classPostsKeys.mine(id),
    queryFn: ({ signal }) => classPostsApi.mine(id, signal),
  });
}

/** A write can reorder the list or touch several classes, so every list of posts is read again. */
export function useInvalidateClassPosts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: classPostsKeys.all });
}
