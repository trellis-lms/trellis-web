import type { Permission } from "@/entities/auth/auth.constants";
import { mockedDomains } from "@/mocks/domains";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import type { AreaSwitch } from "@/shared/lib/featureFlags";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { APP_AREAS, FOCUS_EXEMPT_PATHS, FOCUS_ROUTE_PREFIXES, SWITCHED_ROUTE_RULES } from "./appAreas";
import { AREA_IDS, NAV_MODES } from "./appAreas.constants";
import type { AreaDef, AreaId, NavGroupDef, NavItemDef } from "./appAreas.types";

/**
 * What decides which entries show: the user's permissions, whether the auth domain is mocked and
 * what the server has switched off.
 */
export type NavContext = {
  can: (permission: Permission) => boolean;
  isFixtureMode: boolean;
  closed?: ReadonlySet<AreaSwitch>;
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

/** The server switches the screen at a locale-less path needs. */
export function switchesOfPath(pathname: string): readonly AreaSwitch[] {
  let best: (typeof SWITCHED_ROUTE_RULES)[number] | undefined;
  for (const rule of SWITCHED_ROUTE_RULES) {
    const isMatch = isPathInside(pathname, rule.prefix) && !(rule.isBelowOnly && pathname === rule.prefix);
    if (isMatch && rule.prefix.length > (best?.prefix.length ?? -1)) best = rule;
  }
  return best?.switches ?? [];
}

/** Released in this build and not switched off on the server: what a link may lead to. */
export function isRouteOpen(href: string, closed: ReadonlySet<AreaSwitch> | undefined): boolean {
  const pathname = href.split(/[?#]/, 1)[0] ?? href;
  return isReleaseRouteAvailable(href) && !switchesOfPath(pathname).some((key) => closed?.has(key));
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
  return isRouteOpen(item.href, context.closed);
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

/** The area an account calls home: the one it starts in. */
function homeAreaOf(context: NavContext): AreaDef | undefined {
  const areas = enterableAreas(context);
  return areas.find((candidate) => candidate.landsFirst) ?? areas[0];
}

/** Where a signed-in user starts: the first open entry of the first area they may enter. */
export function landingFor(context: NavContext): string {
  const area = homeAreaOf(context);
  return area ? landingOfArea(area, context) : SITE_ROUTES.home;
}

/**
 * The area the frame around a screen speaks for. The address names one, but an account that may not
 * enter it keeps its own menus and role name beside the refusal.
 */
export function shellAreaOf(requested: AreaDef, context: NavContext): AreaDef {
  if (canEnterArea(requested, context.can)) return requested;
  return homeAreaOf(context) ?? areaById(AREA_IDS.LEARNER);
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
