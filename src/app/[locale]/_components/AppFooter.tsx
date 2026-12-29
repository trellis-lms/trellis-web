"use client";

import { isRouteOpen } from "@/shared/navigation/appAreas.utils";
import { GraduationCap } from "@/ui/icons/lucide";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import { VIDEO_STUDY_ROUTES } from "@/shared/constants/routes/videoStudy.routes";
import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { LegalLinks } from "@/features/legal/shared/LegalLinks";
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
import { cn } from "@/ui/lib/cn";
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
      { key: "videoStudy", href: VIDEO_STUDY_ROUTES.library, visibility: NAV_VISIBILITY.ALWAYS },
      { key: "myClasses", href: LEARNING_ROUTES.learn, visibility: NAV_VISIBILITY.ALWAYS },
    ],
  },
  {
    key: "teach",
    visibility: NAV_VISIBILITY.DEMO,
    links: [
      { key: "studio", href: STUDIO_ROUTES.studio, visibility: NAV_VISIBILITY.DEMO },
      { key: "questionBank", href: STUDIO_ROUTES.studioQuestionBank, visibility: NAV_VISIBILITY.DEMO },
    ],
  },
  {
    key: "about",
    visibility: NAV_VISIBILITY.ALWAYS,
    links: [
      { key: "aboutMe", href: SITE_ROUTES.about, visibility: NAV_VISIBILITY.ALWAYS },
      { key: "notifications", href: NOTIFICATION_ROUTES.notifications, visibility: NAV_VISIBILITY.ALWAYS },
      { key: "signIn", href: AUTH_ROUTES.login, visibility: NAV_VISIBILITY.ALWAYS },
    ],
  },
];

/**
 * Tracks by how many link columns are shown, so a hidden one leaves no empty track. From `sm` the
 * brand has its own row; from `lg` it shares the link columns' row.
 */
const GRID_CLASSES: Record<number, string> = {
  1: "sm:grid-cols-1 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]",
  2: "sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))]",
  3: "sm:grid-cols-3 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]",
};

/**
 * Site-wide footer. It shares `bg-surface` with the header, so the page's chrome frames the tinted
 * hero and the bands between. Every link goes to a screen that exists; nothing is a placeholder.
 */
export function AppFooter({ isDemo }: { isDemo: boolean }) {
  const t = useTranslations("home.footer");
  const tNav = useTranslations("home.nav");
  const { closed } = useAreaSwitches();
  const availability = { isDemo };
  const isShown = (link: FooterColumn["links"][number]) =>
    isRouteOpen(link.href, closed) && isNavVisible(link.visibility, availability);
  const columns = COLUMNS.filter((column) => isNavVisible(column.visibility, availability))
    .map((column) => ({ ...column, links: column.links.filter(isShown) }))
    .filter((column) => column.links.length > 0);

  return (
    <footer className="border-t border-border bg-surface">
      <Container className="py-12">
        <div className={cn("grid grid-cols-2 gap-x-6 gap-y-10", GRID_CLASSES[columns.length])}>
          <div className="col-span-full min-w-0 lg:col-span-1">
            <Link href={SITE_ROUTES.home} className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-control bg-brand text-on-brand">
                <Icon icon={GraduationCap} size="md" />
              </span>
              <span className="text-base font-semibold text-fg">{tNav("brandName")}</span>
            </Link>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-fg-muted lg:max-w-xs">{t("tagline")}</p>
          </div>

          {columns.map((column) => (
            <nav key={column.key} aria-label={t(`${column.key}Title`)} className="min-w-0">
              <h2 className="text-sm font-semibold text-fg">{t(`${column.key}Title`)}</h2>
              <ul className="mt-3 flex flex-col gap-2.5">
                {column.links.map((link) => (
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

        <div className="mt-10 flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-t border-border pt-6 text-xs">
          {/* It calls the page's data sample data, which is only true of the demo. */}
          {isDemo ? <p className="text-fg-subtle">{t("note")}</p> : null}
          <LegalLinks />
        </div>
      </Container>
    </footer>
  );
}
