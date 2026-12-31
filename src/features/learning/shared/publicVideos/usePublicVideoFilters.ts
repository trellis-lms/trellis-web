"use client";

import { useState } from "react";
import type { PublicVideoParams } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_CAPTIONS,
  PUBLIC_VIDEO_KINDS,
  PUBLIC_VIDEO_LENGTHS,
  PUBLIC_VIDEO_LEVELS,
  PUBLIC_VIDEO_SORTS,
  PUBLIC_VIDEO_TOPICS,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { FIRST_PAGE, FIRST_URL_PAGE, PAGE_QUERY } from "@/shared/constants/pagination";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";
import { useUrlFilters } from "@/shared/hooks/useUrlFilters";

export const PUBLIC_VIDEO_QUERY = {
  SEARCH: "q",
  LANGUAGE: "language",
  KIND: "kind",
  TOPIC: "topic",
  LEVEL: "level",
  LENGTH: "length",
  CAPTIONS: "captionKind",
  SORT: "sort",
  PAGE: PAGE_QUERY.PAGE,
} as const;
export type PublicVideoFilterName = Exclude<
  (typeof PUBLIC_VIDEO_QUERY)[keyof typeof PUBLIC_VIDEO_QUERY],
  typeof PUBLIC_VIDEO_QUERY.SEARCH | typeof PUBLIC_VIDEO_QUERY.SORT | typeof PUBLIC_VIDEO_QUERY.PAGE
>;

/** A hand-edited address cannot send a value the backend does not know. */
function known<T extends string>(values: Readonly<Record<string, T>>, raw: string | null): T | undefined {
  return Object.values(values).find((value) => value === raw);
}

/**
 * Search, filters and page number of the public list, kept in the address so Back from a video
 * returns to the same page. Changing what is listed goes back to the first page.
 */
export function usePublicVideoFilters() {
  const { params, write } = useUrlFilters(PUBLIC_VIDEO_QUERY);
  const read = (name: string) => params.get(name);
  const q = read(PUBLIC_VIDEO_QUERY.SEARCH) ?? "";
  const [search, setSearch] = useState(q);
  const urlPage = Number(read(PUBLIC_VIDEO_QUERY.PAGE));
  const page = Number.isInteger(urlPage) && urlPage > FIRST_URL_PAGE ? urlPage - FIRST_URL_PAGE : FIRST_PAGE;
  const query: PublicVideoParams = {
    page,
    q: q || undefined,
    language: read(PUBLIC_VIDEO_QUERY.LANGUAGE) ?? undefined,
    kind: known(PUBLIC_VIDEO_KINDS, read(PUBLIC_VIDEO_QUERY.KIND)),
    topic: known(PUBLIC_VIDEO_TOPICS, read(PUBLIC_VIDEO_QUERY.TOPIC)),
    level: known(PUBLIC_VIDEO_LEVELS, read(PUBLIC_VIDEO_QUERY.LEVEL)),
    length: known(PUBLIC_VIDEO_LENGTHS, read(PUBLIC_VIDEO_QUERY.LENGTH)),
    captionKind: known(PUBLIC_VIDEO_CAPTIONS, read(PUBLIC_VIDEO_QUERY.CAPTIONS)),
    sort: known(PUBLIC_VIDEO_SORTS, read(PUBLIC_VIDEO_QUERY.SORT)),
  };
  const activeCount = [
    query.language,
    query.kind,
    query.topic,
    query.level,
    query.length,
    query.captionKind,
  ].filter(Boolean).length;

  const writeSearch = useDebouncedCallback((value: string) =>
    write({ [PUBLIC_VIDEO_QUERY.SEARCH]: value.trim(), [PUBLIC_VIDEO_QUERY.PAGE]: undefined }),
  );

  return {
    query,
    search,
    activeCount,
    isFiltered: activeCount > 0 || Boolean(q),
    setSearch: (value: string) => {
      setSearch(value);
      writeSearch(value);
    },
    setFilter: (name: PublicVideoFilterName, value: string | undefined) =>
      write({ [name]: value, [PUBLIC_VIDEO_QUERY.PAGE]: undefined }),
    /** The order is not a filter: it lists nothing less, and clearing keeps it. */
    setSort: (value: string) =>
      write({
        [PUBLIC_VIDEO_QUERY.SORT]: value === PUBLIC_VIDEO_SORTS.POPULAR ? undefined : value,
        [PUBLIC_VIDEO_QUERY.PAGE]: undefined,
      }),
    setPage: (next: number) =>
      write({ [PUBLIC_VIDEO_QUERY.PAGE]: next > FIRST_PAGE ? String(next + FIRST_URL_PAGE) : undefined }),
    clear: () => {
      writeSearch.cancel();
      setSearch("");
      write(
        Object.fromEntries(
          Object.values(PUBLIC_VIDEO_QUERY)
            .filter((name) => name !== PUBLIC_VIDEO_QUERY.SORT)
            .map((name) => [name, undefined]),
        ),
      );
    },
  };
}
