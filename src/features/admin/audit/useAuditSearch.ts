"use client";

import { useSearchParams } from "next/navigation";
import type { AuditSearch } from "@/entities/audit/audit.types";
import { parseAuditSearch, toAuditSearchString } from "@/entities/audit/audit.utils";
import { usePathname, useRouter } from "@/i18n/navigation";

/**
 * The tab and every filter live in the URL, so an investigation can be shared and Back restores it.
 * Uses `useSearchParams`; the protected layout supplies the `<Suspense>`.
 */
export function useAuditSearch() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const search = parseAuditSearch(new URLSearchParams(params.toString()));

  const replace = (next: AuditSearch) => {
    const query = toAuditSearchString(next);
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  return {
    search,
    replace,
    change: (changes: Partial<AuditSearch>) => replace({ ...search, ...changes }),
  };
}
