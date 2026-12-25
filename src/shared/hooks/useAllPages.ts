"use client";
import { useEffect } from "react";

type Paged = {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isError: boolean;
  fetchNextPage: () => unknown;
};

/** A picker must offer every choice, so it reads the remaining keyset pages as they become known. */
export function useAllPages({ hasNextPage, isFetchingNextPage, isError, fetchNextPage }: Paged) {
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isError) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isError, fetchNextPage]);
}
