import type { components } from "@/shared/api/generated/openapi";

/**
 * Feature flags the server sends in `GET /api/app-config`, typed by the contract, so a flag the backend
 * does not have is a compile error here, in every reader and in the mock.
 */
export type FeatureFlags = components["schemas"]["ClientFeatureFlags"];
export type FeatureFlagKey = keyof FeatureFlags;

export const AREA_SWITCHES = {
  CLASSES: "classes",
  EXAMS: "exams",
  MY_LEARNING: "myLearning",
  VIDEO: "videoTranscripts",
} as const satisfies Record<string, FeatureFlagKey>;
export type AreaSwitch = (typeof AREA_SWITCHES)[keyof typeof AREA_SWITCHES];

/**
 * The safe values: what the UI shows before config arrives and when the request fails.
 * `guestExamLinks` is acted on by the server alone. `classes`, `exams` and `myLearning` switch whole
 * product areas off; `videoTranscripts` releases video study, video lessons and the review cards.
 */
export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  notificationSearch: false,
  guestExamLinks: false,
  classes: true,
  exams: true,
  myLearning: true,
  videoTranscripts: false,
};

/** Areas not yet released: unlike the other switches, only an explicit `true` opens them. */
const RELEASE_SWITCHES: ReadonlySet<AreaSwitch> = new Set([AREA_SWITCHES.VIDEO]);

/**
 * The areas these flags close. No flags (not known, or the request failed) closes the unreleased
 * areas only.
 */
export function closedAreasOf(flags: Partial<FeatureFlags> | undefined): ReadonlySet<AreaSwitch> {
  return new Set(
    Object.values(AREA_SWITCHES).filter((key) =>
      RELEASE_SWITCHES.has(key) ? flags?.[key] !== true : flags?.[key] === false,
    ),
  );
}

export const FEATURE_FLAGS_STORAGE_KEY = "trellis.featureFlags";

let cachedRaw: string | null = null;
let cachedFlags: FeatureFlags = DEFAULT_FEATURE_FLAGS;

/**
 * Last flags seen, or the defaults. Returns the same object while storage is unchanged, as
 * `useSyncExternalStore` requires. Storage can throw (private mode, blocked site data).
 */
export function readCachedFlags(): FeatureFlags {
  try {
    const raw = window.localStorage.getItem(FEATURE_FLAGS_STORAGE_KEY);
    if (raw === cachedRaw) return cachedFlags;
    cachedRaw = raw;
    cachedFlags = raw
      ? { ...DEFAULT_FEATURE_FLAGS, ...(JSON.parse(raw) as Partial<FeatureFlags>) }
      : DEFAULT_FEATURE_FLAGS;
  } catch {
    cachedFlags = DEFAULT_FEATURE_FLAGS;
  }
  return cachedFlags;
}

export function writeCachedFlags(flags: FeatureFlags): void {
  try {
    window.localStorage.setItem(FEATURE_FLAGS_STORAGE_KEY, JSON.stringify(flags));
  } catch {
    // Not caching only costs a flash of defaults on the next load.
  }
}
