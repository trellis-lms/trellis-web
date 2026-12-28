import type { Permission } from "@/entities/auth/auth.constants";
import { mockedDomains } from "@/mocks/domains";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { APP_AREAS, FOCUS_EXEMPT_PATHS, FOCUS_ROUTE_PREFIXES } from "./appAreas";
import { NAV_MODES } from "./appAreas.constants";
import type { AreaDef, AreaId, NavGroupDef, NavItemDef } from "./appAreas.types";

/** What decides which entries show: the user's permissions and whether the auth domain is mocked. */
export type NavContext = {
  can: (permission: Permission) => boolean;
  isFixtureMode: boolean;
};

const firstSegment = (path: string) => path.split("/").filter(Boolean)[0];

/** First path segment of every route an area owns: what the proxy redirects to sign-in. */
export function protectedSegments(): readonly string[] {
  return [
    ...new Set(
      APP_AREAS.flatMap((area) => area.routes.map((rule) => firstSegment(rule.prefix))).filter(
        (segment): segment is string => segment !== undefined,
      ),
    ),
  ];
}

export function isPathInside(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/** The area a locale-less path renders in, by the longest matching route prefix. */
export function areaOfPath(pathname: string): AreaDef | undefined {
  let best: { area: AreaDef; length: number } | undefined;
  for (const area of APP_AREAS) {
    for (const rule of area.routes) {
      if (isPathInside(pathname, rule.prefix) && rule.prefix.length > (best?.length ?? -1)) {
        best = { area, length: rule.prefix.length };
      }
    }
  }
  return best?.area;
}

/** Whether the screen at `href` shows sample data, as the registry and the mock configuration say. */
export function isSampleDataHref(href: string, domains = mockedDomains()): boolean {
  if (
    APP_AREAS.some((area) => area.routes.some((rule) => rule.isSampleOnly && isPathInside(href, rule.prefix)))
  )
    return true;
  const items = APP_AREAS.flatMap((area) => area.groups.flatMap((group) => group.items));
  const domain = items.find((item) => item.href === href)?.mockDomain;
  return domain !== undefined && domains.has(domain);
}

export function canEnterArea(area: AreaDef, can: NavContext["can"]): boolean {
  return area.entry === null || area.entry.some((permission) => can(permission));
}

function holdsAny(permission: Permission | readonly Permission[], can: NavContext["can"]): boolean {
  return typeof permission === "string" ? can(permission) : permission.some((one) => can(one));
}

function isItemVisible(item: NavItemDef, context: NavContext): boolean {
  if (item.mode === NAV_MODES.FIXTURE && !context.isFixtureMode) return false;
  if (item.permission && !holdsAny(item.permission, context.can)) return false;
  return isReleaseRouteAvailable(item.href);
}

/** The area's groups with only the entries this user may open today; empty groups are dropped. */
export function visibleGroups(area: AreaDef, context: NavContext): readonly NavGroupDef[] {
  return area.groups
    .map((group) => ({ ...group, items: group.items.filter((item) => isItemVisible(item, context)) }))
    .filter((group) => group.items.length > 0);
}

/** Areas the user may enter and that have at least one open entry: the mode switch lists these. */
export function enterableAreas(context: NavContext): readonly AreaDef[] {
  return APP_AREAS.filter(
    (area) => canEnterArea(area, context.can) && visibleGroups(area, context).length > 0,
  );
}

export function landingOfArea(area: AreaDef, context: NavContext): string {
  return visibleGroups(area, context)[0]?.items[0]?.href ?? SITE_ROUTES.home;
}

/** Where a signed-in user starts: the first open entry of the first area they may enter. */
export function landingFor(context: NavContext): string {
  const areas = enterableAreas(context);
  const area = areas.find((candidate) => candidate.landsFirst) ?? areas[0];
  return area ? landingOfArea(area, context) : SITE_ROUTES.home;
}

export function areaById(id: AreaId): AreaDef {
  const area = APP_AREAS.find((candidate) => candidate.id === id);
  if (!area) throw new Error(id);
  return area;
}

export function isFocusPath(pathname: string): boolean {
  if (FOCUS_EXEMPT_PATHS.includes(pathname)) return false;
  return FOCUS_ROUTE_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function isNavItemCurrent(pathname: string, item: NavItemDef): boolean {
  return (
    pathname === item.href ||
    Boolean(item.matchDescendants && isPathInside(pathname, item.href)) ||
    Boolean(item.alsoMatches?.some((path) => pathname === path || isPathInside(pathname, path)))
  );
}

/** The entry the page belongs to. The longest href wins, so a nested entry beats its parent. */
export function currentNavItem(groups: readonly NavGroupDef[], pathname: string): NavItemDef | undefined {
  let best: NavItemDef | undefined;
  for (const item of groups.flatMap((group) => group.items)) {
    if (isNavItemCurrent(pathname, item) && item.href.length > (best?.href.length ?? -1)) best = item;
  }
  return best;
}
