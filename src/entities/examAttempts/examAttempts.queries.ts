"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { examRoundsKeys } from "@/entities/examRounds/examRounds.queries";
import { useAttemptTaker } from "./attemptTaker.context";
import { examAttemptsApi } from "./examAttempts.api";
import { ATTEMPT_STATES, ATTEMPT_WATCH_MS } from "./examAttempts.constants";
import type { AnswerRequest, AttemptView, LeaveRequest } from "./examAttempts.types";

export const examAttemptKeys = {
  all: ["exam-attempts"] as const,
  detail: (id: string) => [...examAttemptKeys.all, "detail", id] as const,
  result: (id: string) => [...examAttemptKeys.all, "result", id] as const,
};

/** The taker's own attempt: the paper in its order, the saved answers and the clock. */
export function useMyAttempt(attemptId: string | undefined, { watch = false }: { watch?: boolean } = {}) {
  const { client } = useAttemptTaker();
  return useQuery({
    queryKey: examAttemptKeys.detail(attemptId ?? ""),
    queryFn: ({ signal }) => client.attempt(attemptId ?? "", signal),
    enabled: Boolean(attemptId),
    // The paper is the taker's working copy; a refetch on focus would count as reading it again
    // while the page holds unsaved edits.
    refetchOnWindowFocus: false,
    // Opening the exam page always reads the paper again: a kept copy has an old clock and old answers.
    refetchOnMount: watch ? "always" : true,
    // The exam page watches a running paper: the teacher's close hands it in on the server.
    refetchInterval: (query) =>
      watch && query.state.data?.state === ATTEMPT_STATES.RUNNING ? ATTEMPT_WATCH_MS : false,
  });
}

/**
 * A handed-in paper as far as its student may read it now. What is open changes with the teacher's
 * release and with the round closing, so opening the page always asks again.
 */
export function useMyResult(attemptId: string, { enabled = true }: { enabled?: boolean } = {}) {
  const { client } = useAttemptTaker();
  return useQuery({
    queryKey: examAttemptKeys.result(attemptId),
    queryFn: ({ signal }) => client.result(attemptId, signal),
    enabled,
    refetchOnMount: "always",
  });
}

/** Starts or resumes: either way the assignment's counts and running attempt change. */
export function useStartAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { roundId: string; key: string }) => examAttemptsApi.start(input.roundId, input.key),
    onSuccess: (view) => queryClient.setQueryData(examAttemptKeys.detail(view.id), view),
    onSettled: () => queryClient.invalidateQueries({ queryKey: examRoundsKeys.all }),
  });
}

export function useSaveAnswers() {
  const { client } = useAttemptTaker();
  return useMutation({
    mutationFn: (input: { attemptId: string; answers: AnswerRequest[] }) =>
      client.saveAnswers(input.attemptId, input.answers),
    // Offline, a paused save would read as "saving" for good; it must fail so the paper says so.
    networkMode: "always",
  });
}

/** The answer is the attempt's leave count and state: a leave at the limit hands the paper in. */
export function useRecordLeaves() {
  const { client } = useAttemptTaker();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { attemptId: string; leaves: LeaveRequest[] }) =>
      client.recordLeaves(input.attemptId, input.leaves),
    onSuccess: (state, input) =>
      queryClient.setQueryData<AttemptView>(examAttemptKeys.detail(input.attemptId), (view) =>
        view
          ? {
              ...view,
              leaveCount: state.leaveCount,
              leaveLimit: state.leaveLimit,
              state: state.state,
              handedInAt: state.handedInAt,
              handInKind: state.handInKind,
            }
          : view,
      ),
  });
}

/** A hand-in ends the attempt: the paper, the assignment (or the link) and the lists all move. */
export function useHandIn() {
  const { client, listsKey } = useAttemptTaker();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { attemptId: string; answers: AnswerRequest[] }) =>
      client.handIn(input.attemptId, input.answers),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: examAttemptKeys.all }),
        queryClient.invalidateQueries({ queryKey: listsKey }),
      ]),
  });
}

/** After the server says the paper is over (a refusal, a leave at the limit): read everything again. */
export function useRefreshAttempt() {
  const { listsKey } = useAttemptTaker();
  const queryClient = useQueryClient();
  return (attemptId: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: examAttemptKeys.detail(attemptId) }),
      queryClient.invalidateQueries({ queryKey: listsKey }),
    ]);
}
