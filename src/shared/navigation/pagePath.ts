import { currentNavItem, isPathInside } from "./appAreas.utils";
import { ACCOUNT_NAV_ITEM, APP_AREAS, SECRET_ADDRESS_PREFIXES } from "./appAreas";
import type { NavItemDef } from "./appAreas.types";

const MASK = "…";
/** A fixed part of an address is lower-case words; anything else names one record. */
const FIXED_SEGMENT = /^[a-z]+(-[a-z]+)*$/;
const FIXED_SEGMENT_MAX_LENGTH = 30;

/** The path alone: decoded, without query or fragment, with repeated and trailing slashes gone. */
function bare(pathname: string): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return undefined;
  }
  const path = (decoded.split(/[?#]/, 1)[0] ?? "").replace(/\/{2,}/g, "/").replace(/(.)\/$/, "$1");
  // Spaces, backslashes and control characters are refused by the backend.
  return path.startsWith("/") && !/[\s\\\p{Cc}]/u.test(path) ? path : undefined;
}

/**
 * What may be attached to something a person sends about a page, from a locale-less pathname;
 * null when the address is secret or is not a plain path.
 */
export function attachablePagePath(pathname: string, maxLength: number): string | null {
  const path = bare(pathname);
  if (!path || path.length > maxLength) return null;
  const lower = path.toLowerCase();
  return SECRET_ADDRESS_PREFIXES.some((prefix) => isPathInside(lower, prefix)) ? null : path;
}

/** The menu entry a page belongs to, whoever is looking, and whether the page is the entry itself. */
export function navPageOf(pathname: string): { item: NavItemDef; isExact: boolean } | undefined {
  const items = APP_AREAS.flatMap((area) => area.groups.flatMap((group) => group.items));
  const item = currentNavItem([{ titleKey: null, items: [...items, ACCOUNT_NAV_ITEM] }], pathname);
  return item && { item, isExact: pathname === item.href };
}

/** The address with everything that names one record hidden, fit to print. */
export function maskedPagePath(pathname: string): string {
  return pathname
    .split("/")
    .map((segment) =>
      !segment || (FIXED_SEGMENT.test(segment) && segment.length <= FIXED_SEGMENT_MAX_LENGTH)
        ? segment
        : MASK,
    )
    .join("/");
}
