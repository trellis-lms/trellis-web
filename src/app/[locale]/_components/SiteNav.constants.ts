import { LEARNER_PREVIEW_ROUTES } from "@/shared/constants/routes/learnerPreview.routes";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { PRACTICE_MODE_ROUTES } from "@/shared/constants/routes/practiceMode.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { STUDY_PACK_ROUTES } from "@/shared/constants/routes/studyPack.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";

/** When a link may be shown. Hiding is only UX: the screens still authorize on their own. */
export const NAV_VISIBILITY = {
  ALWAYS: "always",
  /** The `videoStudy` feature flag is on. */
  VIDEO_STUDY: "videoStudy",
  /** Fixture-only screens: shown while the auth domain is mocked, as the studio layout decides. */
  DEMO: "demo",
} as const;
export type NavVisibility = (typeof NAV_VISIBILITY)[keyof typeof NAV_VISIBILITY];

export type NavAvailability = { isVideoStudyOn: boolean; isDemo: boolean };

export function isNavVisible(visibility: NavVisibility, availability: NavAvailability): boolean {
  if (visibility === NAV_VISIBILITY.VIDEO_STUDY) return availability.isVideoStudyOn;
  if (visibility === NAV_VISIBILITY.DEMO) return availability.isDemo;
  return true;
}

export type HeaderNavEntry = {
  key: "home" | "videoStudy" | "myClasses" | "studyPacks" | "practice" | "examPrep" | "forEducators";
  href: string;
  visibility: NavVisibility;
  /** Leave the entry out while its own page is open: a link to where the visitor already is. */
  hideWhenActive?: boolean;
};

export function isNavHiddenOn(entry: HeaderNavEntry, pathname: string): boolean {
  return Boolean(entry.hideWhenActive) && pathname === entry.href;
}

export const HEADER_NAV: readonly HeaderNavEntry[] = [
  { key: "home", href: SITE_ROUTES.home, visibility: NAV_VISIBILITY.ALWAYS, hideWhenActive: true },
  { key: "videoStudy", href: VIDEO_STUDY_ROUTES.library, visibility: NAV_VISIBILITY.VIDEO_STUDY },
  { key: "myClasses", href: LEARNING_ROUTES.learn, visibility: NAV_VISIBILITY.ALWAYS },
  { key: "studyPacks", href: STUDY_PACK_ROUTES.learning, visibility: NAV_VISIBILITY.DEMO },
  { key: "practice", href: PRACTICE_MODE_ROUTES.learning, visibility: NAV_VISIBILITY.DEMO },
  { key: "examPrep", href: LEARNER_PREVIEW_ROUTES.studyPlan, visibility: NAV_VISIBILITY.DEMO },
  { key: "forEducators", href: STUDIO_ROUTES.studioHome, visibility: NAV_VISIBILITY.DEMO },
];

export type FooterLinkKey =
  | "videoStudy"
  | "myClasses"
  | "progress"
  | "studio"
  | "questionBank"
  | "analytics"
  | "search"
  | "notifications"
  | "signIn";

export type FooterColumnKey = "learn" | "teach" | "about";
