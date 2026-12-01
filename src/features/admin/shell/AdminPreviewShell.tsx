"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { ShieldCheck, Users, LockKeyhole, ListChecks, GraduationCap, ArrowLeft } from "@/ui/icons/lucide";
import { Link, usePathname } from "@/i18n/navigation";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { CAPABILITIES, PERSONAS } from "@/entities/identityAdmin/identityAdmin.constants";
import { cn } from "@/ui/lib/cn";
import { PreviewScenarioPanel } from "../shared/PreviewScenarioPanel";
import { useAdminPreview } from "../shared/AdminPreviewProvider";

const NAV = [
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
] as const;
const LATER = [
  "dashboard",
  "organizations",
  "courses",
  "audit",
  "operations",
  "providers",
  "runs",
  "questions",
  "datasets",
  "evaluations",
  "analytics",
  "settings",
] as const;

export function AdminPreviewShell({ children, controls }: { children: ReactNode; controls: ReactNode }) {
  const t = useTranslations("adminAccess");
  const pathname = usePathname();
  const { can, persona } = useAdminPreview();
  return (
    <div className="min-h-screen bg-canvas text-fg">
      <div className="border-b border-border bg-warning-subtle px-4 py-2 text-center text-xs text-fg">
        {t("preview.banner")}
      </div>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-4 lg:px-8">
        <Link href={ADMIN_PREVIEW_ROUTES.users} className="flex items-center gap-3 font-semibold text-fg">
          <Icon icon={GraduationCap} size="lg" />
          <span>{t("shell.brand")}</span>
          <span className="border-l border-border pl-3 text-sm font-normal text-fg-muted">
            {t("shell.title")}
          </span>
        </Link>
        <div className="flex items-center gap-2">{controls}</div>
      </header>
      <div className="grid min-w-0 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-border bg-surface p-4 lg:border-r lg:border-b-0">
          <p className="mb-4 text-xs font-medium text-fg-muted">{t("shell.workspace")}</p>
          <nav aria-label={t("shell.navigation")} className="flex gap-1 overflow-x-auto lg:flex-col">
            {NAV.filter((item) => can(CAPABILITIES.PORTAL) && can(item.capability)).map((item) => {
              const active =
                pathname.startsWith(item.href) ||
                (pathname === ADMIN_PREVIEW_ROUTES.root && item.key === "users");
              return (
                <Link
                  key={item.key}
                  href={item.href}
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
            })}
          </nav>
          {can(CAPABILITIES.PORTAL) ? (
            <details className="mt-5 hidden lg:block">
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
          <div className="mt-6 hidden border-t border-border pt-4 text-xs text-fg-muted lg:block">
            <p>{t(`personas.${persona}`)}</p>
            <p className="mt-1">{t(persona === PERSONAS.SCOPED ? "scopes.academy" : "scopes.global")}</p>
            <Link className="mt-4 flex items-center gap-2" href={SITE_ROUTES.home}>
              <Icon icon={ArrowLeft} size="xsm" />
              {t("shell.back")}
            </Link>
          </div>
        </aside>
        <div className="min-w-0">
          <div className="px-4 pt-5 lg:px-8">
            <PreviewScenarioPanel />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
