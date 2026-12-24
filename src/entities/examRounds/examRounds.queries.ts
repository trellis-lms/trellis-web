"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { examRoundsApi } from "./examRounds.api";
import { ROUND_PAGE_SIZE } from "./examRounds.constants";
import type { ReleaseChoice, RoundListParams, RoundSettingsRequest } from "./examRounds.types";

export const examRoundsKeys = {
  all: ["exam-rounds"] as const,
  list: (params: RoundListParams) => [...examRoundsKeys.all, "list", params] as const,
  detail: (id: string) => [...examRoundsKeys.all, "detail", id] as const,
  participants: (id: string) => [...examRoundsKeys.all, "participants", id] as const,
  assignments: () => [...examRoundsKeys.all, "assignments"] as const,
  assignment: (id: string) => [...examRoundsKeys.all, "assignments", id] as const,
};

export function useRounds(params: RoundListParams) {
  return useInfiniteQuery({
    queryKey: examRoundsKeys.list(params),
    queryFn: ({ signal, pageParam }) => examRoundsApi.rounds(params, ROUND_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    placeholderData: keepPreviousData,
  });
}

export function useRound(id: string) {
  return useQuery({
    queryKey: examRoundsKeys.detail(id),
    queryFn: ({ signal }) => examRoundsApi.round(id, signal),
  });
}

export function useRoundParticipants(id: string) {
  return useQuery({
    queryKey: examRoundsKeys.participants(id),
    queryFn: ({ signal }) => examRoundsApi.participants(id, signal),
  });
}

export function useMyAssignments() {
  return useQuery({
    queryKey: examRoundsKeys.assignments(),
    queryFn: ({ signal }) => examRoundsApi.myAssignments(signal),
  });
}

export function useMyAssignment(id: string) {
  return useQuery({
    queryKey: examRoundsKeys.assignment(id),
    queryFn: ({ signal }) => examRoundsApi.myAssignment(id, signal),
  });
}

/** A write moves state, counts and lists alike, and a refusal means the screen is behind. */
function useRoundsMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: examRoundsKeys.all }),
  });
}

export const useCreateRound = () =>
  useRoundsMutation(
    (input: { questionSetId: string; draft: boolean; settings: RoundSettingsRequest; key: string }) =>
      examRoundsApi.create(
        { questionSetId: input.questionSetId, draft: input.draft, settings: input.settings },
        input.key,
      ),
  );
export const useUpdateRound = () =>
  useRoundsMutation(
    (input: { id: string; version: number; settings: RoundSettingsRequest; reason?: string }) =>
      examRoundsApi.update(input.id, input.version, { settings: input.settings, reason: input.reason }),
  );
export const useOpenRound = () =>
  useRoundsMutation((input: { id: string; version: number }) => examRoundsApi.open(input.id, input.version));
export const useCloseRound = () =>
  useRoundsMutation((input: { id: string; version: number; reason: string; confirmRunning: boolean }) =>
    examRoundsApi.close(input.id, input.version, input.reason, input.confirmRunning),
  );
export const useCancelRound = () =>
  useRoundsMutation((input: { id: string; version: number; reason: string }) =>
    examRoundsApi.cancel(input.id, input.version, input.reason),
  );
export const useArchiveRound = () =>
  useRoundsMutation((input: { id: string; version: number; reason: string }) =>
    examRoundsApi.archive(input.id, input.version, input.reason),
  );
export const useRestrictParticipants = () =>
  useRoundsMutation((input: { id: string; studentIds: string[]; reason: string; restrict: boolean }) =>
    (input.restrict ? examRoundsApi.restrict : examRoundsApi.restore)(
      input.id,
      input.studentIds,
      input.reason,
    ),
  );
export const useInvalidateParticipants = () =>
  useRoundsMutation((input: { id: string; studentIds: string[]; reason: string }) =>
    examRoundsApi.invalidate(input.id, input.studentIds, input.reason),
  );
export const useReleaseResults = () =>
  useRoundsMutation((input: { id: string; papers: readonly ReleaseChoice[] }) =>
    examRoundsApi.release(input.id, input.papers),
  );
export const useSetAlias = () =>
  useRoundsMutation((input: { id: string; studentId: string; alias: string; reason: string }) =>
    examRoundsApi.alias(input.id, input.studentId, input.alias, input.reason),
  );
export const useRemindRound = () =>
  useRoundsMutation((input: { id: string; studentIds: string[]; text: string; key: string }) =>
    examRoundsApi.remind(input.id, input.studentIds, input.text, input.key),
  );
