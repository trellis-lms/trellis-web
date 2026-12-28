"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { examRoundsApi } from "./examRounds.api";
import { ASSIGNMENT_PAGE_SIZE, PARTICIPANT_PAGE_SIZE, ROUND_PAGE_SIZE } from "./examRounds.constants";
import type {
  AssignmentGroup,
  ReleaseChoice,
  RoundListParams,
  RoundParticipantParams,
  RoundSettingsRequest,
  Seat,
} from "./examRounds.types";

export const examRoundsKeys = {
  all: ["exam-rounds"] as const,
  list: (params: RoundListParams) => [...examRoundsKeys.all, "list", params] as const,
  detail: (id: string) => [...examRoundsKeys.all, "detail", id] as const,
  participants: (id: string, params: RoundParticipantParams, pageSize: number) =>
    [...examRoundsKeys.all, "participants", id, params, pageSize] as const,
  participantCounts: (id: string) => [...examRoundsKeys.all, "participant-counts", id] as const,
  /** Everything on the student's own to-do list: its pages, counts and each assignment. */
  mine: () => [...examRoundsKeys.all, "assignments"] as const,
  assignments: (group: AssignmentGroup) => [...examRoundsKeys.mine(), "list", group] as const,
  assignmentCounts: () => [...examRoundsKeys.mine(), "counts"] as const,
  results: () => [...examRoundsKeys.all, "results", "list"] as const,
  resultCounts: () => [...examRoundsKeys.all, "results", "counts"] as const,
  assignment: (id: string) => [...examRoundsKeys.mine(), id] as const,
};

export function useRounds(params: RoundListParams, { enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    enabled,
    queryKey: examRoundsKeys.list(params),
    queryFn: ({ signal, pageParam }) => examRoundsApi.rounds(params, ROUND_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    placeholderData: keepPreviousData,
  });
}

/** One round at most: for asking whether there is any. */
export function useFirstRound(isEnabled: boolean) {
  return useQuery({
    queryKey: [...examRoundsKeys.all, "first"],
    queryFn: ({ signal }) => examRoundsApi.rounds({}, 1, undefined, signal),
    enabled: isEnabled,
  });
}

export function useRound(id: string) {
  return useQuery({
    queryKey: examRoundsKeys.detail(id),
    queryFn: ({ signal }) => examRoundsApi.round(id, signal),
  });
}

/** The people of a round, searched, filtered and paged by the server. */
export function useRoundParticipants(
  id: string,
  params: RoundParticipantParams = {},
  { pageSize = PARTICIPANT_PAGE_SIZE, enabled = true }: { pageSize?: number; enabled?: boolean } = {},
) {
  return useInfiniteQuery({
    queryKey: examRoundsKeys.participants(id, params, pageSize),
    queryFn: ({ signal, pageParam }) => examRoundsApi.participants(id, params, pageSize, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useRoundParticipantCounts(id: string) {
  return useQuery({
    queryKey: examRoundsKeys.participantCounts(id),
    queryFn: ({ signal }) => examRoundsApi.participantCounts(id, signal),
  });
}

export function useMyAssignments(group: AssignmentGroup, { enabled = true }: { enabled?: boolean } = {}) {
  return useInfiniteQuery({
    queryKey: examRoundsKeys.assignments(group),
    queryFn: ({ signal, pageParam }) =>
      examRoundsApi.myAssignments(group, ASSIGNMENT_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useMyAssignmentCounts() {
  return useQuery({
    queryKey: examRoundsKeys.assignmentCounts(),
    queryFn: ({ signal }) => examRoundsApi.myAssignmentCounts(signal),
  });
}

export function useMyResults() {
  return useInfiniteQuery({
    queryKey: examRoundsKeys.results(),
    queryFn: ({ signal, pageParam }) => examRoundsApi.myResults(ASSIGNMENT_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
  });
}

export function useMyResultCounts() {
  return useQuery({
    queryKey: examRoundsKeys.resultCounts(),
    queryFn: ({ signal }) => examRoundsApi.myResultCounts(signal),
  });
}

export function useMyAssignment(id: string, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: examRoundsKeys.assignment(id),
    queryFn: ({ signal }) => examRoundsApi.myAssignment(id, signal),
    enabled,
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
  useRoundsMutation((input: { id: string; seat: Seat; reason: string; restrict: boolean }) =>
    (input.restrict ? examRoundsApi.restrict : examRoundsApi.restore)(input.id, input.seat, input.reason),
  );
export const useInvalidateParticipants = () =>
  useRoundsMutation((input: { id: string; seat: Seat; reason: string }) =>
    examRoundsApi.invalidate(input.id, input.seat, input.reason),
  );
export const useReleaseResults = () =>
  useRoundsMutation((input: { id: string; papers: readonly ReleaseChoice[] }) =>
    examRoundsApi.release(input.id, input.papers),
  );
export const useSetAlias = () =>
  useRoundsMutation((input: { id: string; seat: Seat; alias: string; reason: string }) =>
    examRoundsApi.alias(input.id, input.seat, input.alias, input.reason),
  );
export const useRemoveGuestDetails = () =>
  useRoundsMutation((input: { id: string; guestId: string }) =>
    examRoundsApi.removeGuestDetails(input.id, input.guestId),
  );
export const useRemindRound = () =>
  useRoundsMutation((input: { id: string; text: string; key: string }) =>
    examRoundsApi.remind(input.id, input.text, input.key),
  );
