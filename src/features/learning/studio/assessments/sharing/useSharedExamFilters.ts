"use client";

import { useState } from "react";
import type { SharedExamParams } from "@/entities/questionSetSharing/questionSetSharing.api";
import { FIRST_PAGE, FIRST_URL_PAGE, PAGE_QUERY } from "@/shared/constants/pagination";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { useUrlFilters } from "@/shared/hooks/useUrlFilters";

const QUERY = { SEARCH: "q", SUBJECT: "subject", PAGE: PAGE_QUERY.PAGE } as const;
const SEARCH_DELAY_MS = 300;

/** Search, subject and page number, kept in the address so Back from an exam returns to the same page. */
export function useSharedExamFilters() {
  const { params, write } = useUrlFilters(QUERY);
  const q = params.get(QUERY.SEARCH) ?? "";
  const subject = params.get(QUERY.SUBJECT) ?? undefined;
  const [search, setSearch] = useState(q);
  const urlPage = Number(params.get(QUERY.PAGE));
  const page = Number.isInteger(urlPage) && urlPage > FIRST_URL_PAGE ? urlPage - FIRST_URL_PAGE : FIRST_PAGE;
  const writeSearch = useDebouncedCallback((value: string) => {
    write({ [QUERY.SEARCH]: value.trim() || undefined, [QUERY.PAGE]: undefined });
  }, SEARCH_DELAY_MS);
  const query: SharedExamParams = { page, q: q || undefined, subject };

  return {
    query,
    search,
    isFiltered: Boolean(q || subject),
    activeCount: subject ? 1 : 0,
    setSearch: (value: string) => {
      setSearch(value);
      writeSearch(value);
    },
    setSubject: (value: string | undefined) => write({ [QUERY.SUBJECT]: value, [QUERY.PAGE]: undefined }),
    setPage: (next: number) =>
      write({ [QUERY.PAGE]: next === FIRST_PAGE ? undefined : String(next + FIRST_URL_PAGE) }),
    clear: () => {
      setSearch("");
      writeSearch.cancel();
      // The tab parameter stays: clearing filters must not leave the shared list.
      write({ [QUERY.SEARCH]: undefined, [QUERY.SUBJECT]: undefined, [QUERY.PAGE]: undefined });
    },
  };
}
