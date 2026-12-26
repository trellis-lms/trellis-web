"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { questionSetSharingApi, type SharedExamParams } from "./questionSetSharing.api";
import { SHARED_EXAM_PAGE_SIZE } from "./questionSetSharing.constants";

export const sharingKeys = {
  all: ["questionSetSharing"] as const,
  shares: (id: string) => [...sharingKeys.all, "shares", id] as const,
  sharedWithMe: (params: SharedExamParams) => [...sharingKeys.all, "sharedWithMe", params] as const,
  read: (id: string) => [...sharingKeys.all, "read", id] as const,
};

export function useExamShares(id: string) {
  return useQuery({
    queryKey: sharingKeys.shares(id),
    queryFn: ({ signal }) => questionSetSharingApi.shares(id, signal),
  });
}

export function useShareExam(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => questionSetSharingApi.share(id, email),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sharingKeys.all }),
  });
}

export function useRevokeExamShare(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (shareId: string) => questionSetSharingApi.revoke(id, shareId),
    // A share already gone answers 404: the list is read again either way.
    onSettled: () => queryClient.invalidateQueries({ queryKey: sharingKeys.all }),
  });
}

/** One numbered page; the previous one stays on screen while the next is read. */
export function useSharedExams(params: SharedExamParams) {
  const query = { size: SHARED_EXAM_PAGE_SIZE, ...params };
  return useQuery({
    queryKey: sharingKeys.sharedWithMe(query),
    queryFn: ({ signal }) => questionSetSharingApi.sharedWithMe(query, signal),
    placeholderData: keepPreviousData,
  });
}

export function useReadExam(id: string) {
  return useQuery({
    queryKey: sharingKeys.read(id),
    queryFn: ({ signal }) => questionSetSharingApi.read(id, signal),
  });
}
