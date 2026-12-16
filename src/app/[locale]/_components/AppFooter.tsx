"use client";

import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { GraduationCap } from "@/ui/icons/lucide";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { useFeatureFlag } from "@/entities/appConfig/appConfig.queries";
import {
  isNavVisible,
  NAV_VISIBILITY,
  type FooterColumnKey,
  type FooterLinkKey,
  type NavVisibility,
} from "./SiteNav.constants";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { Container } from "@/ui/layout/Container";
import { Icon } from "@astryxdesign/core/Icon";

type FooterColumn = {
  key: FooterColumnKey;
  visibility: NavVisibility;
  links: readonly { key: FooterLinkKey; href: string; visibility: NavVisibility }[];
};

const COLUMNS: readonly FooterColumn[] = [
  {
    key: "learn",
    visibility: NAV_VISIBILITY.ALWAYS,
    links: [
      { key: "videoStudy", href: VIDEO_STUDY_ROUTES.library, visibility: NAV_VISIBILITY.VIDEO_STUDY },
      { key: "myClasses", href: LEARNING_ROUTES.learn, visibility: NAV_VISIBILITY.ALWAYS },
      { key: "progress", href: LEARNING_ROUTES.learnProgress, visibility: NAV_VISIBILITY.ALWAYS },
    ],
  },
  {
    key: "teach",
    visibility: NAV_VISIBILITY.DEMO,
    links: [
      { key: "studio", href: STUDIO_ROUTES.studio, visibility: NAV_VISIBILITY.DEMO },
      { key: "questionBank", href: STUDIO_ROUTES.studioQuestionBank, visibility: NAV_VISIBILITY.DEMO },
      { key: "analytics", href: STUDIO_ROUTES.studioAnalytics, visibility: NAV_VISIBILITY.DEMO },
    ],
  },
  {
    key: "about",
    visibility: NAV_VISIBILITY.ALWAYS,
    links: [
      { key: "search", href: LEARNING_ROUTES.search, visibility: NAV_VISIBILITY.ALWAYS },
      { key: "notifications", href: NOTIFICATION_ROUTES.notifications, visibility: NAV_VISIBILITY.ALWAYS },
      { key: "signIn", href: AUTH_ROUTES.login, visibility: NAV_VISIBILITY.ALWAYS },
    ],
  },
];

/**
 * Site-wide footer. It shares `bg-surface` with the header, so the page's chrome frames the tinted
 * hero and the bands between. Every link goes to a screen that exists; nothing is a placeholder.
 */
export function AppFooter({ isDemo }: { isDemo: boolean }) {
  const t = useTranslations("home.footer");
  const tNav = useTranslations("home.nav");
  const isVideoStudyOn = useFeatureFlag("videoStudy");
  const availability = { isVideoStudyOn, isDemo };

  return (
    <footer className="border-t border-border bg-surface">
      <Container className="py-12">
        <div className="grid gap-10 md:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <div className="min-w-0">
            <Link href={SITE_ROUTES.home} className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-control bg-info-subtle text-fg-brand">
                <Icon icon={GraduationCap} size="md" />
              </span>
              <span className="text-base font-semibold text-fg">{tNav("brandName")}</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-fg-muted">{t("tagline")}</p>
          </div>

          {COLUMNS.filter(
            (column) =>
              isNavVisible(column.visibility, availability) &&
              column.links.some(
                (link) => isReleaseRouteAvailable(link.href) && isNavVisible(link.visibility, availability),
              ),
          ).map((column) => (
            <nav key={column.key} aria-label={t(`${column.key}Title`)} className="min-w-0">
              <h2 className="text-sm font-semibold text-fg">{t(`${column.key}Title`)}</h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {column.links
                  .filter(
                    (link) =>
                      isReleaseRouteAvailable(link.href) && isNavVisible(link.visibility, availability),
                  )
                  .map((link) => (
                    <li key={link.key}>
                      <Link
                        href={link.href}
                        className="text-sm text-fg-muted transition-colors duration-fast ease-standard hover:text-fg-brand"
                      >
                        {t(`links.${link.key}`)}
                      </Link>
                    </li>
                  ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="mt-10 border-t border-border pt-6 text-xs text-fg-subtle">{t("note")}</p>
      </Container>
    </footer>
  );
}
