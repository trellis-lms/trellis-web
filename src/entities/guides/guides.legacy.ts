import { GUIDE_KEYS, GUIDE_ROLES, type GuideKey, type GuideRole } from "./guides.constants";

/** What this browser remembered before the choices moved to the server; read once, then removed. */
const START_PREFIX = "trellis.startGuideHidden.";
// Not kept per person: it goes to whoever signs in first on this browser.
const REVIEW_KEY = "trellis.reviewGuideSeen";

export type LegacyGuide = { role: GuideRole; key: GuideKey; storageKey: string };

export function readLegacyGuides(userId: string): LegacyGuide[] {
  const known: LegacyGuide[] = [
    ...Object.values(GUIDE_ROLES).map((role) => ({
      role,
      key: GUIDE_KEYS.START,
      storageKey: `${START_PREFIX}${role}:${userId}`,
    })),
    { role: GUIDE_ROLES.STUDENT, key: GUIDE_KEYS.REVIEW, storageKey: REVIEW_KEY },
  ];
  try {
    return known.filter((guide) => window.localStorage.getItem(guide.storageKey) !== null);
  } catch {
    return [];
  }
}

export function forgetLegacyGuides(guides: readonly LegacyGuide[]): void {
  try {
    guides.forEach((guide) => window.localStorage.removeItem(guide.storageKey));
  } catch {
    // Storage that refuses the removal is read again next time; the server ignores what it has.
  }
}
