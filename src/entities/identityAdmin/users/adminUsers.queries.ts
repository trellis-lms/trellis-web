"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { adminUsersApi } from "./adminUsers.api";
import { ADMIN_USER_PAGE_SIZE, ADMIN_USER_SESSION_PAGE_SIZE } from "./adminUsers.constants";
import type { AdminUserFilters } from "./adminUsers.types";

/** Query keys of the user directory; invalidate `adminUserKeys.all` after any change to an account. */
export const adminUserKeys = {
  all: ["adminUsers"] as const,
  lists: () => [...adminUserKeys.all, "list"] as const,
  list: (filters: AdminUserFilters) => [...adminUserKeys.lists(), filters] as const,
  details: () => [...adminUserKeys.all, "detail"] as const,
  detail: (userId: string) => [...adminUserKeys.details(), userId] as const,
  sessions: (userId: string) => [...adminUserKeys.all, "sessions", userId] as const,
};

/** Keyset pages, newest account first: `fetchNextPage()` appends the next page. */
export function useAdminUsers(filters: AdminUserFilters, enabled = true) {
  return useInfiniteQuery({
    queryKey: adminUserKeys.list(filters),
    queryFn: ({ signal, pageParam }) => adminUsersApi.list(filters, ADMIN_USER_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    // Typing in the search box changes the key; keep the old rows on screen until the new ones arrive.
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useAdminUser(userId: string, enabled = true) {
  return useQuery({
    queryKey: adminUserKeys.detail(userId),
    queryFn: ({ signal }) => adminUsersApi.detail(userId, signal),
    enabled,
  });
}

export function useAdminUserSessions(userId: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: adminUserKeys.sessions(userId),
    queryFn: ({ signal, pageParam }) =>
      adminUsersApi.sessions(userId, ADMIN_USER_SESSION_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    enabled,
  });
}

/**
 * Shared shape of the five lifecycle actions: one `Idempotency-Key` per attempt, a reason, and the
 * whole directory refetched once the call settles (the status, the session count and the list row
 * all change together).
 */
function useUserAction<TResult>(scope: string, run: (reason: string, key: string) => Promise<TResult>) {
  const queryClient = useQueryClient();
  const attempt = useAttemptKey(scope, "user-admin");
  return useMutation({
    mutationFn: (reason: string) => run(reason, attempt.current()),
    onSuccess: () => attempt.settle(true),
    onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: adminUserKeys.all }),
  });
}

// The reason is part of the scope: a retry with edited text is a different request and needs its own key.
export function useSuspendAdminUser(userId: string, reason: string) {
  return useUserAction(`${userId}:suspend:${reason}`, (text, key) =>
    adminUsersApi.suspend(userId, { reason: text }, key),
  );
}

export function useRestoreAdminUser(userId: string, reason: string) {
  return useUserAction(`${userId}:restore:${reason}`, (text, key) =>
    adminUsersApi.restore(userId, { reason: text }, key),
  );
}

export function useRevokeAdminUserSessions(userId: string, reason: string) {
  return useUserAction(`${userId}:revoke-all:${reason}`, (text, key) =>
    adminUsersApi.revokeSessions(userId, { reason: text }, key),
  );
}

export function useRevokeAdminUserSession(userId: string, sessionId: string, reason: string) {
  return useUserAction(`${userId}:revoke:${sessionId}:${reason}`, (text, key) =>
    adminUsersApi.revokeSession(userId, sessionId, { reason: text }, key),
  );
}
