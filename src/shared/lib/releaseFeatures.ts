import { LOCALES } from "@/i18n/routing";
import { APP_AREAS, UNLISTED_ROUTE_RULES } from "@/shared/navigation/appAreas";
import type { RouteRule } from "@/shared/navigation/appAreas.types";

/** Build-time release gates. Only an explicit true enables unfinished UI. */
export const RELEASE_FEATURES = {
  learning: process.env.NEXT_PUBLIC_FEATURE_LEARNING === "true",
  studio: process.env.NEXT_PUBLIC_FEATURE_STUDIO === "true",
  adminPreview: process.env.NEXT_PUBLIC_FEATURE_ADMIN_PREVIEW === "true",
  // Video is integrated end to end: on unless explicitly set to false.
  video: process.env.NEXT_PUBLIC_FEATURE_VIDEO !== "false",
  // Hidden until after go-live; reminders reach students through the bell instead.
  messaging: process.env.NEXT_PUBLIC_FEATURE_MESSAGING === "true",
  // Students sign up themselves, then join a class by code: on unless explicitly set to false.
  registration: process.env.NEXT_PUBLIC_FEATURE_REGISTRATION !== "false",
  // A forgotten password must not need an administrator: on unless explicitly set to false.
  passwordRecovery: process.env.NEXT_PUBLIC_FEATURE_PASSWORD_RECOVERY !== "false",
} as const;

/**
 * Every gated prefix, derived from the area registry so a page is registered once. The longest
 * matching prefix wins, which lets a sub-route (a live admin screen) stay open under a closed area.
 */
const ROUTE_GATES: readonly RouteRule[] = [
  ...APP_AREAS.flatMap((area) => area.routes),
  ...UNLISTED_ROUTE_RULES,
].sort(
  (left, right) =>
    right.prefix.length - left.prefix.length ||
    Number(Boolean(right.isExact)) - Number(Boolean(left.isExact)),
);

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
  const gate = ROUTE_GATES.find(
    (rule) => path === rule.prefix || (!rule.isExact && path.startsWith(`${rule.prefix}/`)),
  );
  return gate?.feature ? RELEASE_FEATURES[gate.feature] : true;
}
