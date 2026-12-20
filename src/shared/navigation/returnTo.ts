import { APP_AREAS } from "./appAreas";
import type { NavItemDef } from "./appAreas.types";
import { currentNavItem } from "./appAreas.utils";

/** The query parameter a link sets so a detail page can send the reader back to where they were. */
export const RETURN_TO_PARAM = "from";

/** `href` carrying the page it was opened from (a locale-free path, as `usePathname` gives it). */
export function withReturnTo(href: string, from: string): string {
  return `${href}?${new URLSearchParams({ [RETURN_TO_PARAM]: from })}`;
}

/**
 * Where a detail page's back button goes. The value comes from the URL, so only an app path that
 * belongs to a registered nav entry is honoured (never another origin); anything else falls back.
 */
export function returnTarget(
  from: string | undefined,
  fallback: string,
): { href: string; item: NavItemDef; isEntry: boolean } {
  const groups = APP_AREAS.flatMap((area) => area.groups);
  const item =
    from && from.startsWith("/") && !from.startsWith("//") ? currentNavItem(groups, from) : undefined;
  // A page below an entry (one class, one result) has no name in the registry: the button says "Back".
  if (from && item) return { href: from, item, isEntry: item.href === from };
  const home = currentNavItem(groups, fallback);
  if (!home) throw new Error(fallback);
  return { href: fallback, item: home, isEntry: home.href === fallback };
}
