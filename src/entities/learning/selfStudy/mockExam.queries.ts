"use client";

import { useCallback } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMe } from "@/entities/auth/auth.queries";
import { useInvalidateMistakes } from "@/entities/learning/mistakes/mistakes.queries";
import { useInvalidateReviewProgress } from "@/entities/learning/review/review.queries";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { mockExamApi } from "./mockExam.api";
import type { MockAnswersBody, MockExam, StartMockExamBody } from "./mockExam.types";
import { selfStudyKeys } from "./selfStudy.queries";

const SUBMIT_RETRIES = 2;

export const mockExamKeys = {
  all: (userId: string, setId: string) => [...selfStudyKeys.learner(userId), "mock", setId] as const,
  page: (userId: string, setId: string, page: number) =>
    [...mockExamKeys.all(userId, setId), "page", page] as const,
  exam: (userId: string, setId: string, examId: string) =>
    [...mockExamKeys.all(userId, setId), "exam", examId] as const,
};

function useLearnerKey(): string {
  return useMe().data?.id ?? "";
}

/** A closed exam counts as a practice: progress, lists, the notebook and the streak move. */
function useInvalidatePractised(setId: string) {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  const invalidateMistakes = useInvalidateMistakes();
  const invalidateStreak = useInvalidateReviewProgress();
  return useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: selfStudyKeys.progress(userId, setId) });
    void queryClient.invalidateQueries({ queryKey: selfStudyKeys.lists(userId) });
    void queryClient.invalidateQueries({ queryKey: selfStudyKeys.summary(userId) });
    void invalidateMistakes();
    void invalidateStreak();
  }, [queryClient, userId, setId, invalidateMistakes, invalidateStreak]);
}

export function useMockExamPage(setId: string, page: number) {
  const userId = useLearnerKey();
  return useQuery({
    queryKey: mockExamKeys.page(userId, setId, page),
    queryFn: ({ signal }) => mockExamApi.list(setId, page, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(userId),
    // Coming back to the history must show an exam started or closed since.
    refetchOnMount: "always",
  });
}

export function useMockExam(setId: string, examId: string | null) {
  const userId = useLearnerKey();
  const invalidatePractised = useInvalidatePractised(setId);
  return useQuery({
    queryKey: mockExamKeys.exam(userId, setId, examId ?? ""),
    queryFn: async ({ signal }) => {
      const exam = await mockExamApi.exam(setId, examId ?? "", signal);
      // The server hands in an exam whose time ran out when it is read, so a read can close one.
      if (exam.submittedAt) invalidatePractised();
      return exam;
    },
    enabled: Boolean(userId && examId),
    // The open exam's answers live on the page; a refetch behind it must not be needed.
    refetchOnWindowFocus: false,
    // Also asked again when the page moves to an exam already held, such as the one just started.
    staleTime: 0,
  });
}

export function useStartMockExam(setId: string) {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  return useMutation({
    mutationFn: (body: StartMockExamBody) => mockExamApi.start(setId, body),
    onSuccess: (exam) => queryClient.setQueryData(mockExamKeys.exam(userId, setId, exam.id), exam),
  });
}

/** Saves run one at a time, in the order asked, so an older answer never lands on a newer one. */
export function useSaveMockAnswers(setId: string, examId: string) {
  return useMutation({
    scope: { id: `mock-answers-${examId}` },
    mutationFn: (body: MockAnswersBody) => mockExamApi.save(setId, examId, body),
  });
}

export function useSubmitMockExam(setId: string, examId: string) {
  const queryClient = useQueryClient();
  const userId = useLearnerKey();
  const invalidatePractised = useInvalidatePractised(setId);
  return useMutation({
    scope: { id: `mock-answers-${examId}` },
    mutationFn: (body: MockAnswersBody) => mockExamApi.submit(setId, examId, body),
    retry: (failures, error) => failures < SUBMIT_RETRIES && isOutcomeUnknown(error),
    onSuccess: (exam: MockExam) => {
      queryClient.setQueryData(mockExamKeys.exam(userId, setId, examId), exam);
      invalidatePractised();
    },
  });
}
