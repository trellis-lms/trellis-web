"use client";

import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { Icon } from "@astryxdesign/core/Icon";
import type { LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMe } from "@/entities/auth/auth.queries";
import { useNotifications } from "@/entities/notification/notification.queries";
import { Link } from "@/i18n/navigation";
import { isReleaseRouteAvailable } from "@/shared/lib/releaseFeatures";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { NOTIFICATION_ROUTES } from "@/shared/constants/routes/notification.routes";
import {
  ArrowRight,
  Clapperboard,
  History,
  ListChecks,
  Settings,
  ShieldCheck,
  Signal,
  Sparkles,
  Users,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const AREAS = [
  { key: "users", href: ADMIN_ROUTES.users, icon: Users, tile: "bg-tint-amber" },
  { key: "roles", href: ADMIN_PREVIEW_ROUTES.roles, icon: ShieldCheck, tile: "bg-tint-mint" },
  { key: "captions", href: ADMIN_PREVIEW_ROUTES.captionSources, icon: Clapperboard, tile: "bg-tint-rose" },
  { key: "questions", href: ADMIN_PREVIEW_ROUTES.questions, icon: ListChecks, tile: "bg-info-subtle" },
  { key: "ai", href: ADMIN_PREVIEW_ROUTES.aiProviders, icon: Sparkles, tile: "bg-tint-mint" },
  { key: "operations", href: ADMIN_PREVIEW_ROUTES.health, icon: Signal, tile: "bg-info-subtle" },
  { key: "audit", href: ADMIN_PREVIEW_ROUTES.audit, icon: History, tile: "bg-tint-amber" },
  { key: "settings", href: ADMIN_PREVIEW_ROUTES.settings, icon: Settings, tile: "bg-tint-rose" },
] as const satisfies readonly { key: string; href: string; icon: LucideIcon; tile: string }[];

/** One class per position: Tailwind only generates class names it can read in the source. */
const STAGGER = [
  "stagger-1",
  "stagger-2",
  "stagger-3",
  "stagger-4",
  "stagger-5",
  "stagger-6",
  "stagger-7",
  "stagger-8",
];

/** The management areas exist only as sample-data screens, so a real backend does not link to them. */
const AVAILABLE_AREAS = AREAS.filter((area) => isReleaseRouteAvailable(area.href));
const HAS_PREVIEW_AREAS = AVAILABLE_AREAS.length > 0;
const LATEST_COUNT = 4;

export function AdminHomeDashboard() {
  const t = useTranslations("admin.dashboard");
  const me = useMe();
  const latest = useNotifications({ first: LATEST_COUNT });
  const notifications = latest.data?.pages[0]?.items ?? [];

  return (
    <section className="flex flex-col gap-6">
      <header className="animate-rise rounded-dialog border border-border bg-surface-warm p-6 md:p-8">
        <h1 className="text-2xl font-semibold text-fg md:text-3xl">
          {t("welcome", { name: me.data?.displayName ?? "" })}
        </h1>
        {HAS_PREVIEW_AREAS ? <p className="mt-2 text-sm text-fg-muted">{t("intro")}</p> : null}
      </header>

      {HAS_PREVIEW_AREAS ? (
        <section aria-label={t("sections")}>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {AVAILABLE_AREAS.map((area, index) => (
              <li key={area.key} className={cn("animate-rise", STAGGER[index])}>
                <Link
                  href={area.href}
                  className="group flex h-full flex-col gap-3 rounded-card border border-border bg-surface p-5 transition-transform duration-normal ease-standard hover:-translate-y-1 hover:border-border-strong"
                >
                  <span
                    className={cn(
                      "grid size-11 place-items-center rounded-control text-fg-brand transition-transform duration-normal ease-emphasized group-hover:scale-110 group-hover:-rotate-6",
                      area.tile,
                    )}
                  >
                    <Icon icon={area.icon} size="md" />
                  </span>
                  <h2 className="text-base font-semibold text-fg">{t(`areas.${area.key}.title`)}</h2>
                  <p className="text-sm text-fg-muted">{t(`areas.${area.key}.body`)}</p>
                  <span className="mt-auto flex items-center gap-1.5 text-sm font-semibold text-fg-brand">
                    {t("open")}
                    <Icon
                      icon={ArrowRight}
                      size="sm"
                      className="transition-transform duration-normal ease-emphasized group-hover:translate-x-1"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {notifications.length > 0 ? (
        <section className="animate-rise rounded-card border border-border bg-surface p-5 stagger-4">
          <h2 className="text-base font-semibold text-fg">{t("latest")}</h2>
          <ul className="mt-3 divide-y divide-border">
            {notifications.map((item) => (
              <li key={item.code}>
                <Link
                  href={NOTIFICATION_ROUTES.notificationDetail(item.code)}
                  className="block py-3 text-sm text-fg-muted hover:text-fg-brand"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  );
}
