"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { adminUserKeys } from "../users/adminUsers.queries";
import { roleGrantsApi } from "./roleGrants.api";
import { GLOBAL_SCOPE, ROLE_GRANT_PAGE_SIZE } from "./roleGrants.constants";
import type { RoleGrantSubject } from "./roleGrants.types";

/** Query keys of the role grants; invalidate `roleGrantKeys.all` after a grant or a revoke. */
export const roleGrantKeys = {
  all: ["roleGrants"] as const,
  subject: (subject: RoleGrantSubject) => [...roleGrantKeys.all, "subject", subject] as const,
};

/** Reading grants needs `platform.role-grants:manage`; pass `enabled` false for anyone without it. */
export function useRoleGrants(subject: RoleGrantSubject, enabled = true) {
  return useInfiniteQuery({
    queryKey: roleGrantKeys.subject(subject),
    queryFn: ({ signal, pageParam }) => roleGrantsApi.list(subject, ROLE_GRANT_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor : undefined),
    enabled,
  });
}

/** A grant also changes the account's `globalRoles`, so the directory is refetched with the grants. */
function useInvalidateAfterGrantChange() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: roleGrantKeys.all }),
      queryClient.invalidateQueries({ queryKey: adminUserKeys.all }),
    ]);
}

/** Gives the account one role at the global scope. */
export function useGrantRole(subject: RoleGrantSubject, role: string) {
  const invalidate = useInvalidateAfterGrantChange();
  const attempt = useAttemptKey(`${subject.subjectId}:grant:${role}`, "role-grant");
  return useMutation({
    mutationFn: () =>
      roleGrantsApi.grant(
        {
          subjectType: subject.subjectType,
          subjectId: subject.subjectId,
          role,
          scopeType: GLOBAL_SCOPE.TYPE,
          scopeId: GLOBAL_SCOPE.ID,
        },
        attempt.current(),
      ),
    onSuccess: () => attempt.settle(true),
    onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
    onSettled: invalidate,
  });
}

export function useRevokeRoleGrant() {
  const invalidate = useInvalidateAfterGrantChange();
  return useMutation({
    mutationFn: (grantId: number) => roleGrantsApi.revoke(grantId),
    onSettled: invalidate,
  });
}
