"use client";

import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan, useMe } from "@/entities/auth/auth.queries";
import { adminUsersApi } from "@/entities/identityAdmin/users/adminUsers.api";
import { adminUserKeys } from "@/entities/identityAdmin/users/adminUsers.queries";
import { auditApi } from "./audit.api";
import { AUDIT_NAME_STALE_MS, AUDIT_PAGE_SIZE, AUDIT_PERSON_SEARCH_LIMIT } from "./audit.constants";
import type { AuditEventQuery, SecurityEventQuery } from "./audit.types";
import { nextAuditCursor } from "./audit.utils";

export const auditKeys = {
  all: ["audit"] as const,
  lists: () => [...auditKeys.all, "events"] as const,
  list: (query: AuditEventQuery, first: number) => [...auditKeys.lists(), query, first] as const,
  settings: () => [...auditKeys.all, "settings"] as const,
};

export const securityEventKeys = {
  all: ["securityEvents"] as const,
  list: (query: SecurityEventQuery) => [...securityEventKeys.all, "list", query] as const,
};

export function useAuditEvents(query: AuditEventQuery, enabled = true, first = AUDIT_PAGE_SIZE) {
  return useInfiniteQuery({
    queryKey: auditKeys.list(query, first),
    queryFn: ({ signal, pageParam }) => auditApi.events(query, first, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextAuditCursor,
    enabled,
    // A changed filter keeps the rows on screen until its own arrive.
    placeholderData: keepPreviousData,
  });
}

export function useSecurityEvents(query: SecurityEventQuery, enabled = true) {
  return useInfiniteQuery({
    queryKey: securityEventKeys.list(query),
    queryFn: ({ signal, pageParam }) => auditApi.securityEvents(query, AUDIT_PAGE_SIZE, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: nextAuditCursor,
    enabled,
    // A changed filter keeps the rows on screen until its own arrive.
    placeholderData: keepPreviousData,
  });
}

export function useAuditSettings() {
  return useQuery({
    queryKey: auditKeys.settings(),
    queryFn: ({ signal }) => auditApi.settings(signal),
  });
}

export function useExportAuditEvents() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (query: AuditEventQuery) => auditApi.export(query),
    // The export is itself recorded, so the list is out of date once it succeeds.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: auditKeys.lists() }),
  });
}

export type ResolvedName = { name?: string; isPending: boolean };

/**
 * Names for the account ids an audit page mentions. The log carries ids only, so each distinct one
 * is read once from the directory (and cached there); without `user:read` only the signed-in
 * person can be named. An id the directory does not know simply stays unnamed.
 */
export function useAccountNames(ids: readonly string[]) {
  const me = useMe();
  const { can } = useCan();
  const canReadUsers = can(PERMISSIONS.USER_READ);
  const myId = me.data?.id;
  const myName = me.data?.displayName;
  const wanted = useMemo(() => [...new Set(ids)].filter((id) => id && id !== myId), [ids, myId]);

  const lookups = useQueries({
    queries: (canReadUsers ? wanted : []).map((id) => ({
      queryKey: adminUserKeys.detail(id),
      queryFn: ({ signal }: { signal: AbortSignal }) => adminUsersApi.detail(id, signal),
      staleTime: AUDIT_NAME_STALE_MS,
      retry: false,
    })),
  });

  const names = new Map<string, ResolvedName>(
    lookups.map((lookup, index) => [
      wanted[index] ?? "",
      { name: lookup.data?.displayName, isPending: lookup.isPending },
    ]),
  );
  if (myId) names.set(myId, { name: myName, isPending: false });
  return { names, myId };
}

export type PersonOption = { id: string; label: string; email?: string };

/** One search of the directory for the "who did it" picker; needs `user:read`. */
export function useSearchPeople() {
  const queryClient = useQueryClient();
  return useCallback(
    async (text: string): Promise<PersonOption[]> => {
      const filters = { q: text.trim() };
      const page = await queryClient.fetchQuery({
        queryKey: [...adminUserKeys.all, "pick", filters] as const,
        queryFn: ({ signal }) => adminUsersApi.list(filters, AUDIT_PERSON_SEARCH_LIMIT, undefined, signal),
      });
      return page.items.map((user) => ({ id: user.id, label: user.displayName, email: user.email }));
    },
    [queryClient],
  );
}
