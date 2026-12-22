"use client";

import { useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { ADMIN_USER_QUERY } from "@/entities/identityAdmin/users/adminUsers.constants";
import type { AdminUserFilters } from "@/entities/identityAdmin/users/adminUsers.types";
import {
  parseCreatedWindow,
  parseSignInWindow,
  parseUserRole,
  parseUserStatus,
  parseUserType,
} from "@/entities/identityAdmin/users/adminUsers.utils";
import { usePathname, useRouter } from "@/i18n/navigation";

/**
 * The directory filters live in the URL (`?q=&status=&type=&role=&created=&signedIn=`), so a search can be shared and Back
 * restores it. The URL is the state: nothing is copied into `useState`. Uses `useSearchParams`, so
 * the page that renders it needs a `<Suspense>` above (the protected layout has one).
 */
export function useAdminUserFilters() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const filters: AdminUserFilters = {
    q: searchParams.get(ADMIN_USER_QUERY.SEARCH)?.trim() || undefined,
    status: parseUserStatus(searchParams.get(ADMIN_USER_QUERY.STATUS)),
    type: parseUserType(searchParams.get(ADMIN_USER_QUERY.TYPE)),
    role: parseUserRole(searchParams.get(ADMIN_USER_QUERY.ROLE)),
    created: parseCreatedWindow(searchParams.get(ADMIN_USER_QUERY.CREATED)),
    signedIn: parseSignInWindow(searchParams.get(ADMIN_USER_QUERY.SIGNED_IN)),
  };

  const write = useCallback(
    (
      changes: Partial<Record<(typeof ADMIN_USER_QUERY)[keyof typeof ADMIN_USER_QUERY], string | undefined>>,
    ) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [name, value] of Object.entries(changes)) {
        if (value) next.set(name, value);
        else next.delete(name);
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [searchParams, pathname, router],
  );

  return {
    filters,
    isFiltered: Boolean(
      filters.q || filters.status || filters.type || filters.role || filters.created || filters.signedIn,
    ),
    setSearch: (value: string) => write({ [ADMIN_USER_QUERY.SEARCH]: value.trim() || undefined }),
    setStatus: (value: string | undefined) => write({ [ADMIN_USER_QUERY.STATUS]: value }),
    setType: (value: string | undefined) => write({ [ADMIN_USER_QUERY.TYPE]: value }),
    setRole: (value: string | undefined) => write({ [ADMIN_USER_QUERY.ROLE]: value }),
    setCreated: (value: string | undefined) => write({ [ADMIN_USER_QUERY.CREATED]: value }),
    setSignedIn: (value: string | undefined) => write({ [ADMIN_USER_QUERY.SIGNED_IN]: value }),
    clear: () =>
      write({
        [ADMIN_USER_QUERY.SEARCH]: undefined,
        [ADMIN_USER_QUERY.STATUS]: undefined,
        [ADMIN_USER_QUERY.TYPE]: undefined,
        [ADMIN_USER_QUERY.ROLE]: undefined,
        [ADMIN_USER_QUERY.CREATED]: undefined,
        [ADMIN_USER_QUERY.SIGNED_IN]: undefined,
      }),
  };
}
