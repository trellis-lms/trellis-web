"use client";
import { useSearchParams } from "next/navigation";
import { GRADEBOOK_QUERY } from "@/entities/instructor/gradebook/gradebook.constants";
import { parseGradebookFilters } from "@/entities/instructor/gradebook/gradebook.selectors";

type QueryKey = (typeof GRADEBOOK_QUERY)[keyof typeof GRADEBOOK_QUERY];

/** The filters are the address: a view can be reopened, sent to someone, and Back restores it. */
export function useGradebookFilters() {
  const params = useSearchParams();
  const write = (changes: Partial<Record<QueryKey, string | undefined>>) => {
    const next = new URLSearchParams(params.toString());
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    const query = next.toString();
    // The rows are already here, so the address changes without asking the server for the page again.
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  };
  return {
    filters: parseGradebookFilters(params),
    write,
    clear: () => write(Object.fromEntries(Object.values(GRADEBOOK_QUERY).map((name) => [name, undefined]))),
  };
}
