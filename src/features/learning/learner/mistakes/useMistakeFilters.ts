"use client";

import { useState } from "react";
import {
  MISTAKE_PAGE_SIZE,
  MISTAKE_SORTS,
  MISTAKE_SOURCES,
  MISTAKE_STATES,
} from "@/entities/learning/mistakes/mistakes.constants";
import type {
  MistakeListQuery,
  MistakeSort,
  MistakeSource,
  MistakeState,
} from "@/entities/learning/mistakes/mistakes.types";
import { FIRST_PAGE, FIRST_URL_PAGE, PAGE_QUERY } from "@/shared/constants/pagination";
import { MISTAKE_ORIGIN_PARAM, MISTAKE_SOURCE_PARAM } from "@/shared/constants/routes/learning.routes";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { useUrlFilters } from "@/shared/hooks/useUrlFilters";

export const ALL = "all";
const QUERY = {
  SOURCE: MISTAKE_SOURCE_PARAM,
  ORIGIN: MISTAKE_ORIGIN_PARAM,
  STATE: "state",
  SEARCH: "q",
  SORT: "sort",
  PAGE: PAGE_QUERY.PAGE,
} as const;
const SEARCH_DELAY_MS = 300;
const SOURCES: readonly MistakeSource[] = Object.values(MISTAKE_SOURCES);
const STATES: readonly MistakeState[] = Object.values(MISTAKE_STATES);
const SORTS: readonly MistakeSort[] = Object.values(MISTAKE_SORTS);

/** What the list is narrowed to, kept in the address so Back returns to the same page. */
export function useMistakeFilters() {
  const { params, write } = useUrlFilters(QUERY);
  const q = params.get(QUERY.SEARCH) ?? "";
  const [search, setSearch] = useState(q);
  const urlState = params.get(QUERY.STATE);
  const urlPage = Number(params.get(QUERY.PAGE));
  const query: MistakeListQuery = {
    source: SOURCES.find((item) => item === params.get(QUERY.SOURCE)) ?? "",
    origin: params.get(QUERY.ORIGIN) ?? "",
    // What is still wrong is what the notebook opens on.
    state: urlState === ALL ? "" : (STATES.find((item) => item === urlState) ?? MISTAKE_STATES.OPEN),
    q,
    sort: SORTS.find((item) => item === params.get(QUERY.SORT)) ?? MISTAKE_SORTS.RECENT,
    page: Number.isInteger(urlPage) && urlPage > FIRST_URL_PAGE ? urlPage - FIRST_URL_PAGE : FIRST_PAGE,
    size: MISTAKE_PAGE_SIZE,
  };
  const writeSearch = useDebouncedCallback((value: string) => {
    write({ [QUERY.SEARCH]: value.trim() || undefined, [QUERY.PAGE]: undefined });
  }, SEARCH_DELAY_MS);
  // A new filter starts from the first page: the old page number means nothing in it.
  const narrow = (changes: Partial<Record<(typeof QUERY)[keyof typeof QUERY], string | undefined>>) =>
    write({ ...changes, [QUERY.PAGE]: undefined });

  return {
    query,
    search,
    isNarrowed: Boolean(query.source || query.origin || query.q),
    setSearch: (value: string) => {
      setSearch(value);
      writeSearch(value);
    },
    setSource: (value: MistakeSource | "") =>
      narrow({ [QUERY.SOURCE]: value || undefined, [QUERY.ORIGIN]: undefined }),
    setOrigin: (value: string) => narrow({ [QUERY.ORIGIN]: value || undefined }),
    setState: (value: MistakeState | "") =>
      narrow({ [QUERY.STATE]: value === MISTAKE_STATES.OPEN ? undefined : value || ALL }),
    setSort: (value: MistakeSort) =>
      narrow({ [QUERY.SORT]: value === MISTAKE_SORTS.RECENT ? undefined : value }),
    setPage: (next: number) =>
      write({ [QUERY.PAGE]: next === FIRST_PAGE ? undefined : String(next + FIRST_URL_PAGE) }),
    clear: () => {
      setSearch("");
      writeSearch.cancel();
      narrow({
        [QUERY.SOURCE]: undefined,
        [QUERY.ORIGIN]: undefined,
        [QUERY.SEARCH]: undefined,
        [QUERY.STATE]: undefined,
      });
    },
  };
}
