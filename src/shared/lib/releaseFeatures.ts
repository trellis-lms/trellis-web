import { LOCALES } from "@/i18n/routing";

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

const ROUTE_GATES: readonly (readonly [string, boolean])[] = [
  ["/admin-preview/users", true],
  ["/admin-preview/settings/maintenance", true],
  ["/admin-preview", RELEASE_FEATURES.adminPreview],
  ["/learn", RELEASE_FEATURES.learning],
  ["/assessments", RELEASE_FEATURES.learning],
  ["/study-packs", RELEASE_FEATURES.learning],
  ["/studio", RELEASE_FEATURES.studio],
  ["/preview", RELEASE_FEATURES.studio],
  ["/learner-preview", RELEASE_FEATURES.learnerPreview],
  ["/home", RELEASE_FEATURES.overview],
  ["/video", RELEASE_FEATURES.video],
  ["/courses", RELEASE_FEATURES.catalog],
  ["/catalog", RELEASE_FEATURES.catalog],
  ["/pricing", RELEASE_FEATURES.catalog],
  ["/educators", RELEASE_FEATURES.studio],
  ["/resources", RELEASE_FEATURES.catalog],
  ["/search", RELEASE_FEATURES.search],
  ["/register", RELEASE_FEATURES.registration],
  ["/verify-email", RELEASE_FEATURES.registration],
  ["/forgot-password", RELEASE_FEATURES.passwordRecovery],
  ["/reset-password", RELEASE_FEATURES.passwordRecovery],
];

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
