"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { MobileNav } from "@astryxdesign/core/MobileNav";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import {
  ShieldCheck,
  Users,
  LockKeyhole,
  ListChecks,
  GraduationCap,
  ArrowLeft,
  LayoutDashboard,
  BookOpen,
  Layers,
  History,
  Settings,
  Bell,
  Menu,
  Sparkles,
  CircleUserRound,
} from "@/ui/icons/lucide";
import { Link, usePathname } from "@/i18n/navigation";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { AUTH_ROUTES } from "@/shared/constants/routes/auth.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { CAPABILITIES, PERSONAS } from "@/entities/identityAdmin/identityAdmin.constants";
import { IconTile } from "@/ui/primitives/IconTile";
import { cn } from "@/ui/lib/cn";
import { PreviewScenarioPanel } from "../shared/preview/PreviewScenarioPanel";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";

const NAV = [
  {
    key: "dashboard",
    href: ADMIN_PREVIEW_ROUTES.root,
    capability: CAPABILITIES.OVERVIEW_READ,
    icon: LayoutDashboard,
  },
  { key: "users", href: ADMIN_PREVIEW_ROUTES.users, capability: CAPABILITIES.USERS_READ, icon: Users },
  { key: "roles", href: ADMIN_PREVIEW_ROUTES.roles, capability: CAPABILITIES.ACCESS_READ, icon: ShieldCheck },
  {
    key: "permissions",
    href: ADMIN_PREVIEW_ROUTES.permissions,
    capability: CAPABILITIES.ACCESS_READ,
    icon: LockKeyhole,
  },
  {
    key: "grants",
    href: ADMIN_PREVIEW_ROUTES.grants,
    capability: CAPABILITIES.ACCESS_READ,
    icon: ListChecks,
  },
  {
    key: "organizations",
    href: ADMIN_PREVIEW_ROUTES.organizations,
    capability: CAPABILITIES.GOVERNANCE_READ,
    icon: Layers,
  },
  {
    key: "cohorts",
    href: ADMIN_PREVIEW_ROUTES.cohorts,
    capability: CAPABILITIES.GOVERNANCE_READ,
    icon: Users,
  },
  {
    key: "courses",
    href: ADMIN_PREVIEW_ROUTES.courses,
    capability: CAPABILITIES.GOVERNANCE_READ,
    icon: BookOpen,
  },
  { key: "audit", href: ADMIN_PREVIEW_ROUTES.audit, capability: CAPABILITIES.AUDIT_READ, icon: History },
  {
    key: "privacy",
    href: ADMIN_PREVIEW_ROUTES.privacy,
    capability: CAPABILITIES.PRIVACY_READ,
    icon: LockKeyhole,
  },
  {
    key: "settings",
    href: ADMIN_PREVIEW_ROUTES.settings,
    capability: CAPABILITIES.SETTINGS_READ,
    icon: Settings,
  },
  {
    key: "maintenance",
    href: ADMIN_PREVIEW_ROUTES.maintenance,
    capability: CAPABILITIES.SETTINGS_READ,
    icon: Settings,
  },
  {
    key: "flags",
    href: ADMIN_PREVIEW_ROUTES.flags,
    capability: CAPABILITIES.SETTINGS_READ,
    icon: ListChecks,
  },
  {
    key: "announcements",
    href: ADMIN_PREVIEW_ROUTES.announcements,
    capability: CAPABILITIES.ANNOUNCEMENTS_READ,
    icon: Bell,
  },
  {
    key: "operations",
    href: ADMIN_PREVIEW_ROUTES.events,
    capability: CAPABILITIES.OPERATIONS_READ,
    icon: History,
  },
  {
    key: "providers",
    href: ADMIN_PREVIEW_ROUTES.aiProviders,
    capability: CAPABILITIES.AI_READ,
    icon: Sparkles,
  },
  { key: "runs", href: ADMIN_PREVIEW_ROUTES.aiRuns, capability: CAPABILITIES.AI_READ, icon: ListChecks },
  {
    key: "questions",
    href: ADMIN_PREVIEW_ROUTES.questions,
    capability: CAPABILITIES.QUESTIONS_READ,
    icon: BookOpen,
  },
  {
    key: "datasets",
    href: ADMIN_PREVIEW_ROUTES.datasets,
    capability: CAPABILITIES.DATASETS_READ,
    icon: Layers,
  },
] as const;
const LATER = ["evaluations", "analytics"] as const;

const MOBILE_NAV_ID = "admin-preview-mobile-nav";
const DESKTOP_MEDIA_QUERY = "(min-width: 64rem)";

export function AdminPreviewShell({ children, controls }: { children: ReactNode; controls: ReactNode }) {
  const t = useTranslations("adminAccess");
  const tAccount = useTranslations("common.nav");
  const pathname = usePathname();
  const contentRef = useRef<HTMLDivElement>(null);
  const { can, persona } = useAdminPreview();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsMenuOpen(false);
      }
    };
    query.addEventListener("change", onChange);

    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  const navigationLinks = NAV.filter((item) => can(CAPABILITIES.PORTAL) && can(item.capability)).map(
    (item) => {
      const activeHref = [...NAV]
        .sort((left, right) => right.href.length - left.href.length)
        .find((entry) => pathname === entry.href || pathname.startsWith(`${entry.href}/`))?.href;
      const inOperations = pathname.startsWith(ADMIN_PREVIEW_ROUTES.operations);
      const groupHref = pathname.startsWith(ADMIN_PREVIEW_ROUTES.ai)
        ? pathname.startsWith(ADMIN_PREVIEW_ROUTES.aiRuns)
          ? ADMIN_PREVIEW_ROUTES.aiRuns
          : ADMIN_PREVIEW_ROUTES.aiProviders
        : inOperations
          ? ADMIN_PREVIEW_ROUTES.events
          : activeHref;
      const active = item.href === groupHref;
      return (
        <Link
          key={item.key}
          href={item.href}
          onClick={() => setIsMenuOpen(false)}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex shrink-0 items-center gap-3 rounded-control px-3 py-2.5 text-sm text-fg-muted hover:bg-surface-hover",
            active && "bg-info-subtle font-medium text-fg-brand",
          )}
        >
          <Icon icon={item.icon} size="sm" />
          {t(`nav.${item.key}`)}
        </Link>
      );
    },
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas text-fg">
      <div className="shrink-0 border-b border-border bg-warning-subtle px-4 py-2 text-center text-xs text-fg">
        {t("preview.banner")}
      </div>
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-border bg-surface px-4 lg:gap-3 lg:px-8">
        <Link
          href={ADMIN_PREVIEW_ROUTES.users}
          className="flex shrink-0 items-center gap-2 font-semibold text-fg lg:gap-3"
        >
          <IconTile icon={GraduationCap} />
          <span>{t("shell.brand")}</span>
          <span className="hidden border-l border-border pl-3 text-sm font-normal text-fg-muted sm:inline">
            {t("shell.title")}
          </span>
        </Link>
        <div className="ml-auto flex shrink-0 items-center gap-1">{controls}</div>
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          label={tAccount("account")}
          tooltip={tAccount("account")}
          href={AUTH_ROUTES.account}
          icon={<Icon icon={CircleUserRound} size="md" />}
          className="shrink-0"
        />
        <Button
          variant="ghost"
          size="sm"
          isIconOnly
          label={t("shell.openMenu")}
          tooltip={t("shell.openMenu")}
          icon={<Icon icon={Menu} size="sm" />}
          aria-expanded={isMenuOpen}
          aria-controls={MOBILE_NAV_ID}
          className="shrink-0 border-l border-border lg:hidden"
          onClick={() => setIsMenuOpen(true)}
        />
      </header>
      <MobileNav
        id={MOBILE_NAV_ID}
        isOpen={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        header={t("shell.navigation")}
        label={t("shell.navigation")}
        side="end"
      >
        <nav aria-label={t("shell.navigation")} className="flex flex-col gap-1">
          {navigationLinks}
        </nav>
      </MobileNav>
      <div className="grid min-h-0 min-w-0 flex-1 overflow-hidden lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden min-h-0 min-w-0 flex-col overflow-hidden border-r border-border bg-surface p-4 lg:flex">
          <p className="mb-4 shrink-0 text-xs font-medium text-fg-muted">{t("shell.workspace")}</p>
          <nav
            aria-label={t("shell.navigation")}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          >
            <div className="flex flex-col gap-1">{navigationLinks}</div>
          </nav>
          {can(CAPABILITIES.PORTAL) ? (
            <details className="mt-5 hidden shrink-0 lg:block">
              <summary className="cursor-pointer text-xs text-fg-muted">{t("shell.upcoming")}</summary>
              <ul className="mt-3 flex flex-col gap-3">
                {LATER.map((key) => (
                  <li key={key} aria-disabled className="px-3 text-sm text-fg-subtle">
                    {t(`nav.${key}`)}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          <div className="mt-6 hidden shrink-0 border-t border-border pt-4 text-xs text-fg-muted lg:block">
            <p>{t(`personas.${persona}`)}</p>
            <p className="mt-1">{t(persona === PERSONAS.SCOPED ? "scopes.academy" : "scopes.global")}</p>
            <Link className="mt-4 flex items-center gap-2" href={SITE_ROUTES.home}>
              <Icon icon={ArrowLeft} size="xsm" />
              {t("shell.back")}
            </Link>
          </div>
        </aside>
        <div
          ref={contentRef}
          role="region"
          aria-label={t("shell.content")}
          tabIndex={0}
          className="min-h-0 min-w-0 overflow-y-auto overscroll-contain"
        >
          <div className="px-4 pt-5 lg:px-8">
            <PreviewScenarioPanel />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
