"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { ApiError } from "@/shared/api/apiError";
import { appConfigKeys } from "@/entities/appConfig/appConfig.queries";
import { authApi } from "./auth.api";
import { AUTH_ERRORS, type Permission } from "./auth.constants";
import { SESSION_NOTICES, setSessionNotice } from "./auth.notice";
import { endSession, forgetLocalData, startSession, useSession } from "./auth.session";
import type { LoginPayload, SessionView } from "./auth.types";

/** Query keys for the auth domain, all under one prefix so one call invalidates the domain. */
export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
};

/** The signed-in user changes only through login/logout, which update this cache themselves. */
const ME_STALE_TIME_MS = 5 * 60_000;

export function useMe() {
  const { signedIn, hydrated } = useSession();
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: ({ signal }) => authApi.me(signal),
    enabled: hydrated && signedIn,
    staleTime: ME_STALE_TIME_MS,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    // The screen offered a method the server no longer allows: read the settings again.
    onError: async (error) => {
      if (error instanceof ApiError && error.code === AUTH_ERRORS.AUTH_METHOD_DISABLED) {
        await queryClient.invalidateQueries({ queryKey: appConfigKeys.all });
      }
    },
    onSuccess: async ({ user, accessExpiresAt, previousSessionReplaced }: SessionView) => {
      // Either way the sign-in page's "closed elsewhere" note has done its job.
      setSessionNotice(previousSessionReplaced ? SESSION_NOTICES.REPLACED_OTHER : null);
      await queryClient.cancelQueries();
      queryClient.removeQueries();
      // The login answer already carries the user, so `useMe()` starts with it instead of asking again.
      queryClient.setQueryData(authKeys.me(), user);
      startSession(accessExpiresAt);
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    // The BFF revokes the session on the backend and expires the cookie, even if the backend fails.
    mutationFn: () => authApi.logout(),
    // Sign out locally even if the server call fails: the user asked to leave.
    onSettled: () => {
      endSession();
      forgetLocalData();
      queryClient.removeQueries();
    },
  });
}

/**
 * `can(permission)` for the signed-in user. UI gating only: hiding a button is never
 * authorization; the backend checks every request.
 */
export function useCan(): {
  can: (permission: Permission) => boolean;
  canAny: (permissions: readonly Permission[]) => boolean;
  isPending: boolean;
} {
  const me = useMe();
  const permissions = me.data?.permissions;
  const can = useCallback(
    (permission: Permission) => permissions?.includes(permission) ?? false,
    [permissions],
  );
  const canAny = useCallback(
    (wanted: readonly Permission[]) => wanted.some((permission) => can(permission)),
    [can],
  );
  return { can, canAny, isPending: me.isPending };
}
