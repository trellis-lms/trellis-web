"use client";

import { useSearchParams } from "next/navigation";
import { FEEDBACK_KINDS, FEEDBACK_QUERY, FEEDBACK_STATES } from "@/entities/feedback/feedback.constants";
import type { FeedbackFilters } from "@/entities/feedback/feedback.types";
import { usePathname, useRouter } from "@/i18n/navigation";

const oneOf = <T extends string>(values: Record<string, T>, value: string | null): T | undefined =>
  Object.values(values).find((candidate) => candidate === value);

/** Search and filters live in the address, so Back restores them. The protected layout has `<Suspense>`. */
export function useFeedbackSearch() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const filters: FeedbackFilters = {
    q: params.get(FEEDBACK_QUERY.SEARCH)?.trim() || undefined,
    kind: oneOf(FEEDBACK_KINDS, params.get(FEEDBACK_QUERY.KIND)),
    state: oneOf(FEEDBACK_STATES, params.get(FEEDBACK_QUERY.STATE)),
  };
  const replace = (next: FeedbackFilters) => {
    const query = new URLSearchParams(
      Object.entries(next).filter((entry): entry is [string, string] => Boolean(entry[1])),
    ).toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };
  return {
    filters,
    isFiltered: Boolean(filters.q || filters.kind || filters.state),
    change: (changes: FeedbackFilters) => replace({ ...filters, ...changes }),
    clear: () => replace({}),
  };
}
