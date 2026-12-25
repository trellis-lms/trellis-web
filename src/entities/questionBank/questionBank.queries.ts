"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { questionBankApi } from "./questionBank.api";
import { EXAM_PAGE_SIZE } from "./questionBank.constants";
import type { BankContent, ExamRequest, QuestionListParams, QuestionRequest } from "./questionBank.types";

export const questionBankKeys = {
  all: ["question-bank"] as const,
  banks: () => [...questionBankKeys.all, "banks"] as const,
  questions: (params: QuestionListParams) => [...questionBankKeys.all, "questions", params] as const,
  question: (id: string) => [...questionBankKeys.all, "question", id] as const,
  questionRevisions: (id: string) => [...questionBankKeys.all, "question-revisions", id] as const,
  exams: () => [...questionBankKeys.all, "exams"] as const,
  exam: (id: string, revision?: number) => [...questionBankKeys.all, "exam", id, revision ?? null] as const,
  revisions: (id: string) => [...questionBankKeys.all, "revisions", id] as const,
};

export function useBanks() {
  return useQuery({
    queryKey: questionBankKeys.banks(),
    queryFn: ({ signal }) => questionBankApi.banks(signal),
  });
}

export function useQuestions(params: QuestionListParams) {
  return useInfiniteQuery({
    queryKey: questionBankKeys.questions(params),
    queryFn: ({ signal, pageParam }) => questionBankApi.questions(params, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    placeholderData: keepPreviousData,
  });
}

export function useQuestion(id: string) {
  return useQuery({
    queryKey: questionBankKeys.question(id),
    queryFn: ({ signal }) => questionBankApi.question(id, signal),
    // The form edits a snapshot; a background refetch must not replace what the teacher is typing.
    refetchOnWindowFocus: false,
  });
}

export function useQuestionRevisions(id: string) {
  return useQuery({
    queryKey: questionBankKeys.questionRevisions(id),
    queryFn: ({ signal }) => questionBankApi.questionRevisions(id, signal),
  });
}

export function useExams() {
  return useInfiniteQuery({
    queryKey: questionBankKeys.exams(),
    queryFn: ({ signal, pageParam }) => questionBankApi.exams(EXAM_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
  });
}

/** One exam at most: for asking whether there is any. */
export function useFirstExam(isEnabled: boolean) {
  return useQuery({
    queryKey: [...questionBankKeys.exams(), "first"],
    queryFn: ({ signal }) => questionBankApi.exams(1, undefined, signal),
    enabled: isEnabled,
  });
}

/** `revision` absent reads the latest one. */
export function useExam(id: string, revision?: number) {
  return useQuery({
    queryKey: questionBankKeys.exam(id, revision),
    queryFn: ({ signal }) => questionBankApi.exam(id, revision, signal),
    refetchOnWindowFocus: false,
    // The editor saves against the revision it reads, so opening one always asks the server again.
    refetchOnMount: "always",
    placeholderData: keepPreviousData,
  });
}

export function useExamRevisions(id: string) {
  return useQuery({
    queryKey: questionBankKeys.revisions(id),
    queryFn: ({ signal }) => questionBankApi.examRevisions(id, signal),
  });
}

/** A write changes banks' counts, lists and exams alike, so the whole domain is refetched. */
function useDomainMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: questionBankKeys.all }),
  });
}

export const useCreateBank = () =>
  useDomainMutation((content: BankContent) => questionBankApi.createBank(content));
export const useRenameBank = () =>
  useDomainMutation((input: { id: string; version: number; content: BankContent }) =>
    questionBankApi.renameBank(input.id, input.version, input.content),
  );
export const useArchiveBank = () =>
  useDomainMutation((input: { id: string; version: number }) =>
    questionBankApi.archiveBank(input.id, input.version),
  );
export const useCreateQuestion = () =>
  useDomainMutation((input: { question: QuestionRequest; key: string }) =>
    questionBankApi.createQuestion(input.question, input.key),
  );
export const useUpdateQuestion = () =>
  useDomainMutation((input: { id: string; revision: number; question: QuestionRequest }) =>
    questionBankApi.updateQuestion(input.id, input.revision, input.question),
  );
export const useCreateExam = () =>
  useDomainMutation((input: { exam: ExamRequest; key: string }) =>
    questionBankApi.createExam(input.exam, input.key),
  );
export const useSaveExam = () =>
  useDomainMutation((input: { id: string; revision: number; exam: ExamRequest }) =>
    questionBankApi.saveExam(input.id, input.revision, input.exam),
  );
export const useCopyQuestions = () =>
  useDomainMutation(
    (input: {
      targetId: string;
      revision: number;
      sourceQuestionSetId: string;
      questionRevisionIds: string[];
    }) =>
      questionBankApi.copyQuestions(input.targetId, input.revision, {
        sourceQuestionSetId: input.sourceQuestionSetId,
        questionRevisionIds: input.questionRevisionIds,
      }),
  );
