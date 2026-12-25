"use client";
import { useSearchParams } from "next/navigation";

/** Filters kept in the address: a view can be reopened, sent to someone, and Back restores it. */
export function useUrlFilters<Name extends string>(names: Readonly<Record<string, Name>>) {
  const params = useSearchParams();
  const write = (changes: Partial<Record<Name, string | undefined>>) => {
    const next = new URLSearchParams(params.toString());
    for (const [name, value] of Object.entries<string | undefined>(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    const query = next.toString();
    // Only the list below reads these, so the address changes without asking the server for the page again.
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  };
  const clear = () =>
    write(
      Object.fromEntries(Object.values(names).map((name) => [name, undefined])) as Partial<
        Record<Name, undefined>
      >,
    );
  return { params, write, clear };
}
