import type shell from "@/i18n/messages/en/shell.json";
import type { Permission } from "@/entities/auth/auth.constants";
import type { MockDomain } from "@/mocks/domains";
import type { AreaSwitch } from "@/shared/lib/featureFlags";
import type { RELEASE_FEATURES } from "@/shared/lib/releaseFeatures";
import type { AREA_IDS, NAV_ACTIONS, NAV_ICON_KEYS, NAV_MODES } from "./appAreas.constants";

export type AreaId = (typeof AREA_IDS)[keyof typeof AREA_IDS];
export type NavIconKey = (typeof NAV_ICON_KEYS)[number];
export type NavMode = (typeof NAV_MODES)[keyof typeof NAV_MODES];
export type ReleaseFeatureKey = keyof typeof RELEASE_FEATURES;

/** Message keys of `shell.nav` and `shell.groups`: a registry entry without a label fails typecheck. */
export type NavLabelKey = keyof typeof shell.nav;
export type NavGroupKey = keyof typeof shell.groups;

export type NavItemDef = {
  labelKey: NavLabelKey;
  href: string;
  icon: NavIconKey;
  /** Shows this entry (given a list, any of them); the backend still checks every call. */
  permission?: Permission | readonly Permission[];
  /** Where the entry is shown; omitted means in both modes. */
  mode?: NavMode;
  /** Active on `href` and everything below it, not only on `href` itself. */
  matchDescendants?: boolean;
  /** Other paths whose pages belong to this entry though their URL sits elsewhere (and everything below them). */
  alsoMatches?: readonly string[];
  hasDot?: boolean;
  /** The backend domain the entry's screen reads: mocked, the screen shows sample data. */
  mockDomain?: MockDomain;
};

export type NavActionId = (typeof NAV_ACTIONS)[keyof typeof NAV_ACTIONS];

/** An entry with no address: the shell carries out its action. */
export type NavActionDef = Pick<NavItemDef, "labelKey" | "icon"> & { action: NavActionId };

export type NavEntryDef = NavItemDef | NavActionDef;

export type NavGroupDef = {
  /** `null` for the first group, which carries no heading. */
  titleKey: NavGroupKey | null;
  items: readonly NavItemDef[];
  /**
   * Secondary entries: the heading becomes a toggle. The list starts open and can be folded away.
   */
  foldable?: boolean;
};

/** A URL prefix and the release flag that opens it; `null` means always open. */
export type RouteRule = {
  prefix: string;
  feature: ReleaseFeatureKey | null;
  /** The rule covers the page at the prefix alone, so what is below it keeps its own gate. */
  isExact?: boolean;
  /** The screens below have no backend at all, so they show sample data whatever is mocked. */
  isSampleOnly?: boolean;
};

/**
 * A URL prefix whose screens need server switches on (all of them). The longest matching prefix
 * wins, so a sub-route with an empty list stays open under a switched one.
 */
export type SwitchRule = {
  prefix: string;
  switches: readonly AreaSwitch[];
  /** The rule covers what is below the prefix, not the page at the prefix itself. */
  isBelowOnly?: boolean;
};

export type AreaDef = {
  id: AreaId;
  /** Holding any of these opens the area; `null` means every signed-in user. */
  entry: readonly Permission[] | null;
  /** An account that may enter this area starts here, ahead of the order of the sidebar. */
  landsFirst?: boolean;
  routes: readonly RouteRule[];
  groups: readonly NavGroupDef[];
};
