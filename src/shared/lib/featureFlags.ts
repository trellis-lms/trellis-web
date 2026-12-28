/**
 * Feature flags the server sends in `GET /api/app-config`. Typed, so a misspelt flag is a
 * compile error (DataHub's hook takes a plain string).
 *
 * Every default is the safe value: what the UI shows before config arrives, when the request
 * fails, and for a flag an older backend does not know. Review the flag-off branch as carefully
 * as the flag-on branch.
 */
export type FeatureFlags = {
  /** Sample: search box on the notification list. */
  notificationSearch: boolean;
  /** YouTube transcript study (/video). Mock-only until the backend contract lands. */
  videoStudy: boolean;
  /** Server switches for whole product areas: an area is closed only by an explicit `false`. */
  classes: boolean;
  exams: boolean;
  myLearning: boolean;
};
export type FeatureFlagKey = keyof FeatureFlags;

export const AREA_SWITCHES = {
  CLASSES: "classes",
  EXAMS: "exams",
  MY_LEARNING: "myLearning",
} as const satisfies Record<string, FeatureFlagKey>;
export type AreaSwitch = (typeof AREA_SWITCHES)[keyof typeof AREA_SWITCHES];

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  notificationSearch: false,
  // On outside production so the mock is reachable without a config round trip; off in a real build.
  videoStudy: process.env.NODE_ENV !== "production",
  classes: true,
  exams: true,
  myLearning: true,
};

/** The areas these flags close. No flags (not known, or the request failed) closes nothing. */
export function closedAreasOf(flags: Partial<FeatureFlags> | undefined): ReadonlySet<AreaSwitch> {
  return new Set(Object.values(AREA_SWITCHES).filter((key) => flags?.[key] === false));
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
