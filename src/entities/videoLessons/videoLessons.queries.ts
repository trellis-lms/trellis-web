"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { examRoundsKeys } from "@/entities/examRounds/examRounds.queries";
import { useAllPages } from "@/shared/hooks/useAllPages";
import { videoLessonsApi } from "./videoLessons.api";
import {
  ASSIGNMENT_PAGE_SIZE,
  ASSIGNMENT_PICKER_PAGE_SIZE,
  ROSTER_STUDENT_PAGE_SIZE,
} from "./videoLessons.constants";
import type {
  AssignVideoLessonBody,
  LessonContentBody,
  RemindBody,
  RosterQuery,
  VideoLessonQuery,
} from "./videoLessons.types";

const UPCOMING_POLL_MS = 60_000;
/** The device's clock may run ahead of the server's, so a lesson due to open is asked for again soon. */
const OPENING_POLL_MS = 2_000;
const EDITING = "editing";

export const videoLessonsKeys = {
  all: ["videoLessons"] as const,
  list: (query: VideoLessonQuery, size: number) => [...videoLessonsKeys.all, "list", query, size] as const,
  totals: () => [...videoLessonsKeys.all, "totals"] as const,
  detail: (id: string) => [...videoLessonsKeys.all, "detail", id] as const,
  editing: (id: string) => [...videoLessonsKeys.all, EDITING, id] as const,
  ofLesson: (id: string) => [...videoLessonsKeys.all, "ofLesson", id] as const,
  ofClass: (classId: string) => [...videoLessonsKeys.all, "ofClass", classId] as const,
  cardFigures: (classId: string) => [...videoLessonsKeys.ofClass(classId), "cardFigures"] as const,
  assignment: (id: string) => [...videoLessonsKeys.all, "assignment", id] as const,
  students: (id: string, query: RosterQuery) =>
    [...videoLessonsKeys.assignment(id), "students", query] as const,
  student: (id: string, studentId: string) =>
    [...videoLessonsKeys.assignment(id), "student", studentId] as const,
  mine: (id: string) => ["myVideoAssignment", id] as const,
};

export function useVideoLessons(query: VideoLessonQuery, size: number) {
  return useInfiniteQuery({
    queryKey: videoLessonsKeys.list(query, size),
    queryFn: ({ signal, pageParam }) => videoLessonsApi.lessons(query, size, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => (page.hasNext ? page.nextCursor : undefined),
    placeholderData: keepPreviousData,
  });
}

export const useVideoLessonTotals = (isEnabled = true) =>
  useQuery({
    queryKey: videoLessonsKeys.totals(),
    queryFn: ({ signal }) => videoLessonsApi.totals(signal),
    enabled: isEnabled,
  });

export const useVideoLesson = (id: string) =>
  useQuery({
    queryKey: videoLessonsKeys.detail(id),
    queryFn: ({ signal }) => videoLessonsApi.lesson(id, signal),
  });

/**
 * The lesson an editor starts from. Always read again on opening and never while it is open: the
 * editor owns the text from there, and an old copy would carry an old version.
 */
export const useVideoLessonToEdit = (id: string) =>
  useQuery({
    queryKey: videoLessonsKeys.editing(id),
    queryFn: ({ signal }) => videoLessonsApi.lesson(id, signal),
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });

const nextCursor = (page: { hasNext?: boolean; nextCursor?: string }) =>
  page.hasNext ? page.nextCursor : undefined;

/** Every assignment of a lesson, newest first: they fill the report's picker. */
export function useAssignmentsOfLesson(id: string) {
  const query = useInfiniteQuery({
    queryKey: videoLessonsKeys.ofLesson(id),
    queryFn: ({ signal, pageParam }) =>
      videoLessonsApi.assignmentsOfLesson(id, ASSIGNMENT_PICKER_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    select: (data) => data.pages.flatMap((page) => page.items),
  });
  useAllPages(query);
  return query;
}

export const useVideoAssignmentsOfClass = (classId: string) =>
  useInfiniteQuery({
    queryKey: videoLessonsKeys.ofClass(classId),
    queryFn: ({ signal, pageParam }) =>
      videoLessonsApi.assignmentsOfClass(classId, ASSIGNMENT_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    placeholderData: keepPreviousData,
  });

export const useAssignmentStudents = (id: string, query: RosterQuery) =>
  useInfiniteQuery({
    queryKey: videoLessonsKeys.students(id, query),
    queryFn: ({ signal, pageParam }) =>
      videoLessonsApi.students(id, query, ROSTER_STUDENT_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    placeholderData: keepPreviousData,
  });

export const useClassCardFigures = (classId: string) =>
  useQuery({
    queryKey: videoLessonsKeys.cardFigures(classId),
    queryFn: ({ signal }) => videoLessonsApi.cardFiguresOfClass(classId, signal),
  });

export const useVideoAssignment = (id: string) =>
  useQuery({
    queryKey: videoLessonsKeys.assignment(id),
    queryFn: ({ signal }) => videoLessonsApi.assignment(id, signal),
  });

export const useVideoAssignmentStudent = (id: string, studentId: string) =>
  useQuery({
    queryKey: videoLessonsKeys.student(id, studentId),
    queryFn: ({ signal }) => videoLessonsApi.student(id, studentId, signal),
  });

/** A lesson, its cards and its assignments all show the same facts, so a write refreshes them together. */
export function useInvalidateVideoLessons() {
  const queryClient = useQueryClient();
  return () =>
    queryClient.invalidateQueries({
      queryKey: videoLessonsKeys.all,
      // The open editor keeps its own copy, one save ahead of the server.
      predicate: ({ queryKey }) => !queryKey.includes(EDITING),
    });
}

function useLessonMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const invalidate = useInvalidateVideoLessons();
  return useMutation({ mutationFn, onSettled: invalidate });
}

export const useCreateVideoLesson = () =>
  useLessonMutation((input: { content: LessonContentBody; key: string }) =>
    videoLessonsApi.create(input.content, input.key),
  );
export const useAssignVideoLesson = () =>
  useLessonMutation((input: { lessonId: string; body: AssignVideoLessonBody; key: string }) =>
    videoLessonsApi.assign(input.lessonId, input.body, input.key),
  );
export const useRemindVideoAssignment = () =>
  useLessonMutation((input: { id: string; body: RemindBody; key: string }) =>
    videoLessonsApi.remind(input.id, input.body, input.key),
  );

export const useChangeAssignmentDue = () =>
  useLessonMutation((input: { id: string; dueAt: string }) =>
    videoLessonsApi.changeDue(input.id, { dueAt: input.dueAt }),
  );
export const useCancelAssignment = () => useLessonMutation((id: string) => videoLessonsApi.cancel(id));

export const useMyVideoAssignment = (id: string) =>
  useQuery({
    queryKey: videoLessonsKeys.mine(id),
    queryFn: ({ signal }) => videoLessonsApi.mine(id, signal),
    // A student who waits on the page gets the lesson when it opens, or sooner if the teacher moves it.
    refetchInterval: ({ state }) => {
      if (!state.data || state.data.open) return false;
      const untilOpen = Date.parse(state.data.opensAt) - Date.now();
      return Math.min(UPCOMING_POLL_MS, Math.max(OPENING_POLL_MS, untilOpen));
    },
  });

/** The student's to-do list counts what is done in a lesson. */
export function useInvalidateMyAssignments() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: examRoundsKeys.mine() });
}
