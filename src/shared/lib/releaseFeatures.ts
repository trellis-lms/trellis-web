import { LOCALES } from "@/i18n/routing";
import { APP_AREAS, UNLISTED_ROUTE_RULES } from "@/shared/navigation/appAreas";

/** Build-time release gates. Only an explicit true enables unfinished UI. */
export const RELEASE_FEATURES = {
  learning: process.env.NEXT_PUBLIC_FEATURE_LEARNING === "true",
  studio: process.env.NEXT_PUBLIC_FEATURE_STUDIO === "true",
  learnerPreview: process.env.NEXT_PUBLIC_FEATURE_LEARNER_PREVIEW === "true",
  adminPreview: process.env.NEXT_PUBLIC_FEATURE_ADMIN_PREVIEW === "true",
  overview: process.env.NEXT_PUBLIC_FEATURE_OVERVIEW === "true",
  // Video is integrated end to end: on unless explicitly set to false.
  video: process.env.NEXT_PUBLIC_FEATURE_VIDEO !== "false",
  catalog: process.env.NEXT_PUBLIC_FEATURE_CATALOG === "true",
  search: process.env.NEXT_PUBLIC_FEATURE_SEARCH === "true",
  registration: process.env.NEXT_PUBLIC_FEATURE_REGISTRATION === "true",
  passwordRecovery: process.env.NEXT_PUBLIC_FEATURE_PASSWORD_RECOVERY === "true",
} as const;

/**
 * Every gated prefix, derived from the area registry so a page is registered once. The longest
 * matching prefix wins, which lets a sub-route (a live admin screen) stay open under a closed area.
 */
const ROUTE_GATES: readonly (readonly [string, boolean])[] = [
  ...APP_AREAS.flatMap((area) => area.routes),
  ...UNLISTED_ROUTE_RULES,
]
  .map((rule): readonly [string, boolean] => [
    rule.prefix,
    rule.feature ? RELEASE_FEATURES[rule.feature] : true,
  ])
  .sort((left, right) => right[0].length - left[0].length);

/** Shared by the server route guard and all locale-aware navigation, including Astryx links. */
export function isReleaseRouteAvailable(href: string): boolean {
  if (!href.startsWith("/") || href.startsWith("//")) return true;
  let pathname: string;
  try {
    pathname = decodeURIComponent(href.split(/[?#]/, 1)[0] ?? "/");
  } catch {
    return false;
  }
  const segments = pathname.split("/").filter(Boolean);
  if (LOCALES.some((locale) => locale === segments[0])) segments.shift();
  const path = `/${segments.join("/")}`;
  return ROUTE_GATES.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`))?.[1] ?? true;
}
