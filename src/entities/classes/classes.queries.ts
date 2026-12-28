"use client";

import { AREA_SWITCHES } from "@/shared/lib/featureFlags";
import { useIsAreaOpen } from "@/entities/appConfig/appConfig.queries";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { classesApi } from "./classes.api";
import {
  CLASS_PAGE_SIZE,
  CLASSMATE_PAGE_SIZE,
  INVITE_PAGE_SIZE,
  MEMBER_PAGE_SIZE,
} from "./classes.constants";
import type { ClassListParams, ClassRequest } from "./classes.types";

export const classesKeys = {
  all: ["classes"] as const,
  list: (params: ClassListParams) => [...classesKeys.all, "list", params] as const,
  detail: (id: string) => [...classesKeys.all, "detail", id] as const,
  members: (id: string, includeRemoved: boolean) =>
    [...classesKeys.all, "members", id, includeRemoved] as const,
  invites: (id: string) => [...classesKeys.all, "invites", id] as const,
  mine: () => [...classesKeys.all, "mine"] as const,
  myClass: (id: string) => [...classesKeys.all, "mine", id] as const,
  classmates: (id: string, q: string) => [...classesKeys.myClass(id), "classmates", q] as const,
};

const nextCursor = (page: { hasNext?: boolean; nextCursor?: string }) =>
  page.hasNext ? page.nextCursor : undefined;

export function useClasses(params: ClassListParams) {
  // Exam and video screens list classes too; with classes off they list none and ask for none.
  const isOpen = useIsAreaOpen(AREA_SWITCHES.CLASSES);
  return useInfiniteQuery({
    enabled: isOpen,
    queryKey: classesKeys.list(params),
    queryFn: ({ signal, pageParam }) => classesApi.classes(params, CLASS_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    placeholderData: keepPreviousData,
  });
}

/** An empty id reads nothing: the create form has no class yet. */
export function useTeachingClass(id: string) {
  return useQuery({
    queryKey: classesKeys.detail(id),
    queryFn: ({ signal }) => classesApi.teachingClass(id, signal),
    enabled: Boolean(id),
  });
}

/** Members in the order they joined; former members only when asked. */
export function useClassMembers(id: string, includeRemoved: boolean) {
  return useInfiniteQuery({
    queryKey: classesKeys.members(id, includeRemoved),
    queryFn: ({ signal, pageParam }) =>
      classesApi.members(id, includeRemoved, MEMBER_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
  });
}

export function useClassInvites(id: string) {
  return useInfiniteQuery({
    queryKey: classesKeys.invites(id),
    queryFn: ({ signal, pageParam }) => classesApi.invites(id, INVITE_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
  });
}

export function useMyClasses() {
  return useQuery({ queryKey: classesKeys.mine(), queryFn: ({ signal }) => classesApi.myClasses(signal) });
}

export function useMyClass(id: string) {
  return useQuery({
    queryKey: classesKeys.myClass(id),
    queryFn: ({ signal }) => classesApi.myClass(id, signal),
  });
}

export function useMyClassmates(id: string, q: string) {
  return useInfiniteQuery({
    queryKey: classesKeys.classmates(id, q),
    queryFn: ({ signal, pageParam }) =>
      classesApi.myClassmates(id, q, CLASSMATE_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextCursor,
    placeholderData: keepPreviousData,
  });
}

/** A write changes counts, lists and rosters alike, so the whole domain is refetched. */
function useClassesMutation<Input, Output>(mutationFn: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: classesKeys.all }),
  });
}

export const useCreateClass = () =>
  useClassesMutation((input: { body: ClassRequest; key: string }) =>
    classesApi.createClass(input.body, input.key),
  );
export const useEditClass = () =>
  useClassesMutation((input: { id: string; version: number; body: ClassRequest }) =>
    classesApi.editClass(input.id, input.version, input.body),
  );
export const useArchiveClass = () =>
  useClassesMutation((input: { id: string; version: number }) =>
    classesApi.archiveClass(input.id, input.version),
  );
export const useRestoreClass = () =>
  useClassesMutation((input: { id: string; version: number }) =>
    classesApi.restoreClass(input.id, input.version),
  );
export const useRemoveMember = () =>
  useClassesMutation((input: { id: string; studentId: string }) =>
    classesApi.removeMember(input.id, input.studentId),
  );
export const useCreateInvite = () =>
  useClassesMutation((input: { id: string; key: string }) => classesApi.createInvite(input.id, input.key));
export const useRevokeInvite = () =>
  useClassesMutation((input: { id: string; inviteId: string }) =>
    classesApi.revokeInvite(input.id, input.inviteId),
  );
export const useAcceptInvite = () => useClassesMutation((code: string) => classesApi.accept(code));
