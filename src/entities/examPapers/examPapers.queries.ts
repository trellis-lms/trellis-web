"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { examRoundsKeys } from "@/entities/examRounds/examRounds.queries";
import { examPapersApi } from "./examPapers.api";
import type { GradeRequest } from "./examPapers.types";

/** Under the rounds' key: releasing, voiding and restricting a student all change their papers. */
export const examPapersKeys = {
  all: [...examRoundsKeys.all, "papers"] as const,
  paper: (attemptId: string) => [...examPapersKeys.all, attemptId] as const,
  history: (attemptId: string) => [...examPapersKeys.all, attemptId, "history"] as const,
};

export function useTeacherPaper(attemptId: string) {
  return useQuery({
    queryKey: examPapersKeys.paper(attemptId),
    queryFn: ({ signal }) => examPapersApi.paper(attemptId, signal),
  });
}

export function useGradeHistory(attemptId: string, enabled: boolean) {
  return useQuery({
    queryKey: examPapersKeys.history(attemptId),
    queryFn: ({ signal }) => examPapersApi.history(attemptId, signal),
    enabled,
  });
}

/** A refusal means another tab marked the paper, so the newest one is read either way. */
export function useGradePaper(attemptId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: GradeRequest) => examPapersApi.grade(attemptId, body),
    onSuccess: (paper) => queryClient.setQueryData(examPapersKeys.paper(attemptId), paper),
    onSettled: () => queryClient.invalidateQueries({ queryKey: examRoundsKeys.all }),
  });
}

/** Whether it worked or the paper had ended meanwhile, the round's lists are read again. */
export function useRecoverDevice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { attemptId: string; reason: string }) =>
      examPapersApi.recoverDevice(input.attemptId, input.reason),
    onSettled: () => queryClient.invalidateQueries({ queryKey: examRoundsKeys.all }),
  });
}
