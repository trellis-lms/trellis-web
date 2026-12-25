"use client";

import { useState } from "react";
import { FIRST_PAGE, FIRST_URL_PAGE } from "@/shared/constants/pagination";

/** The part of a `useInfiniteQuery` result over keyset pages that paging one at a time needs. */
type CursorQuery<T> = {
  data?: { pages: readonly { items: readonly T[] }[] } | undefined;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
};

/** The page on screen and what the pager under it needs. */
export type CursorPages<T> = {
  /** Undefined until the first page is here. */
  items: readonly T[] | undefined;
  /** 1-based, as the pager shows it. */
  page: number;
  totalPages: number;
  isLoading: boolean;
  goTo: (page: number) => Promise<void>;
};

/**
 * Shows a keyset list one page at a time instead of growing it. A keyset page has no total, so the
 * pager numbers the pages loaded so far plus one more while the server says there is a next page;
 * opening that one fetches it, and going back reuses what is cached.
 *
 * @param filters what the list is searched or filtered by, when it can be: a change opens the first
 *   page again
 */
export function useCursorPages<T>(query: CursorQuery<T>, filters?: unknown): CursorPages<T> {
  const list = JSON.stringify(filters);
  const [index, setIndex] = useState(FIRST_PAGE),
    [shownList, setShownList] = useState(list);
  if (list !== shownList) {
    setShownList(list);
    setIndex(FIRST_PAGE);
  }
  const pages = query.data?.pages ?? [];
  // A refetch may bring fewer pages: stay on one that exists.
  const current = Math.min(index, Math.max(FIRST_PAGE, pages.length - 1));
  const goTo = async (page: number) => {
    const target = page - FIRST_URL_PAGE;
    if (target >= pages.length) {
      // Only the page right after the loaded ones is offered, so one fetch reaches it.
      if (!query.hasNextPage || target > pages.length) return;
      await query.fetchNextPage();
    }
    setIndex(target);
  };
  return {
    items: pages[current]?.items,
    page: current + FIRST_URL_PAGE,
    totalPages: Math.max(pages.length, 1) + (query.hasNextPage ? 1 : 0),
    isLoading: query.isFetchingNextPage,
    goTo,
  };
}
