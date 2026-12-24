"use client";

import { useLocale, useTranslations } from "next-intl";
import { Badge, type BadgeVariant } from "@astryxdesign/core/Badge";
import { Icon } from "@astryxdesign/core/Icon";
import {
  ArrowLeft,
  Bell,
  CalendarClock,
  Check,
  Circle,
  CircleAlert,
  Globe,
  History,
  Megaphone,
  Users,
} from "@/ui/icons/lucide";
import { IconTile } from "@/ui/primitives/IconTile";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { WORKSPACE_ACTIONS } from "@/entities/adminWorkspace/adminWorkspace.constants";
import {
  NOTIFICATION_STATUSES,
  type NotificationStatus,
} from "@/entities/notification/notification.constants";
import type { AdminAnnouncement } from "@/entities/adminWorkspace/adminWorkspace.types";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { cn } from "@/ui/lib/cn";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { TrailName } from "@/shared/navigation/TrailName";

const STATUS_VARIANTS: Record<NotificationStatus, BadgeVariant> = {
  DRAFT: "neutral",
  PUBLISHED: "success",
  ARCHIVED: "warning",
};

export function AnnouncementStatus({ status }: { status: NotificationStatus }) {
  const t = useTranslations("adminAccess");
  return <Badge variant={STATUS_VARIANTS[status]} label={t(`notificationStates.${status}`)} />;
}

export function AnnouncementDetail({ announcement }: { announcement: AdminAnnouncement }) {
  const t = useTranslations("adminAccess");
  const locale = useLocale();
  const { model } = useAdminWorkspace();
  const { can } = useAdminPreview();
  const archivedAt = model.audit.find(
    (entry) => entry.action === WORKSPACE_ACTIONS.ARCHIVE_ANNOUNCEMENT && entry.target === announcement.id,
  )?.at;
  const timeline = [
    { key: "created", at: announcement.createdAt, complete: true },
    { key: "published", at: announcement.publishedAt, complete: Boolean(announcement.publishedAt) },
    { key: "archived", at: archivedAt, complete: announcement.status === NOTIFICATION_STATUSES.ARCHIVED },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <TrailName name={announcement.title} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={ADMIN_PREVIEW_ROUTES.announcements}
          className="flex items-center gap-2 text-sm text-fg-muted hover:text-fg-brand"
        >
          <Icon icon={ArrowLeft} size="sm" />
          {t("announcement.back")}
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs text-fg-muted">
            {t("announcement.revision", { version: formatNumber(announcement.revision, locale) })}
          </span>
          <AnnouncementStatus status={announcement.status} />
        </div>
      </div>
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <article className="overflow-hidden rounded-card border border-border bg-surface">
            <header className="flex items-center gap-3 border-b border-border bg-info-subtle px-6 py-5">
              <IconTile icon={Megaphone} />
              <div>
                <p className="text-xs font-medium text-fg-brand uppercase">
                  {t("announcement.previewLabel")}
                </p>
                <p className="mt-1 text-sm text-fg-muted">{t("announcement.previewHint")}</p>
              </div>
            </header>
            <div className="flex flex-col gap-6 p-6 md:p-8">
              <div className="flex flex-wrap items-center gap-3 border-b border-border pb-5">
                <span className="grid size-10 place-items-center rounded-control bg-surface-sunken text-fg-brand">
                  <Icon icon={Bell} size="md" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-fg">{t("shell.brand")}</p>
                  <p className="mt-1 text-xs text-fg-muted">{t("announcement.sender")}</p>
                </div>
                {announcement.publishedAt ? (
                  <time className="ml-auto text-xs text-fg-muted" dateTime={announcement.publishedAt}>
                    {formatDateTime(announcement.publishedAt, locale)}
                  </time>
                ) : null}
              </div>
              <h2 className="text-2xl font-semibold text-fg">{announcement.title}</h2>
              <p className="text-base leading-relaxed whitespace-pre-wrap text-fg-muted">
                {announcement.body}
              </p>
              <footer className="flex flex-wrap items-center gap-4 border-t border-border pt-5 text-xs text-fg-muted">
                <span className="flex items-center gap-2">
                  <Icon icon={Users} size="xsm" />
                  {t(`notificationAudiences.${announcement.audience}`)}
                </span>
                <span className="flex items-center gap-2">
                  <Icon icon={Globe} size="xsm" />
                  {t(`scopes.${announcement.scope}`)}
                </span>
              </footer>
            </div>
          </article>
          <section className="flex items-start gap-3 rounded-control border border-border bg-surface px-5 py-4">
            <Icon icon={CircleAlert} size="md" className="mt-0.5 shrink-0 text-fg-subtle" />
            <div>
              <h2 className="text-sm font-medium text-fg">{t("announcement.deliveryTitle")}</h2>
              <p className="mt-1 text-sm leading-relaxed text-fg-muted">
                {t("workspace.deliveryUnavailable")}
              </p>
            </div>
          </section>
        </div>
        <aside className="flex min-w-0 flex-col gap-5">
          <section className="rounded-card border border-border bg-surface p-5">
            <div className="flex items-center gap-2">
              <Icon icon={Globe} size="sm" className="text-fg-brand" />
              <h2 className="text-sm font-semibold">{t("announcement.details")}</h2>
            </div>
            <dl className="mt-5 flex flex-col gap-4 text-sm">
              {[
                {
                  label: t("workspace.audience"),
                  value: t(`notificationAudiences.${announcement.audience}`),
                },
                { label: t("fields.scope"), value: t(`scopes.${announcement.scope}`) },
                {
                  label: t("workspace.severity"),
                  value: t(`notificationSeverities.${announcement.severity}`),
                },
                { label: t("workspace.version"), value: formatNumber(announcement.revision, locale) },
              ].map((entry) => (
                <div key={entry.label} className="flex items-start justify-between gap-3">
                  <dt className="text-fg-muted">{entry.label}</dt>
                  <dd className="text-right font-medium text-fg">{entry.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="rounded-card border border-border bg-surface p-5">
            <div className="flex items-center gap-2">
              <Icon icon={CalendarClock} size="sm" className="text-fg-brand" />
              <h2 className="text-sm font-semibold">{t("announcement.timeline")}</h2>
            </div>
            <ol className="mt-5 flex flex-col gap-5">
              {timeline.map((entry) => (
                <li key={entry.key} className="flex gap-3">
                  <span
                    className={cn(
                      "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-surface-sunken text-fg-subtle",
                      entry.complete && "bg-info-subtle text-fg-brand",
                    )}
                  >
                    <Icon icon={entry.complete ? Check : Circle} size="xsm" />
                  </span>
                  <div>
                    <p className={cn("text-sm text-fg-subtle", entry.complete && "font-medium text-fg")}>
                      {t(`announcement.steps.${entry.key}`)}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-fg-muted">
                      {entry.at
                        ? formatDateTime(entry.at, locale)
                        : t(entry.complete ? "announcement.recorded" : "announcement.notYet")}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
            {can(CAPABILITIES.AUDIT_READ) ? (
              <Link
                className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-xs font-medium text-fg-brand"
                href={ADMIN_ROUTES.audit}
              >
                <Icon icon={History} size="xsm" />
                {t("workspace.openAudit")}
              </Link>
            ) : null}
          </section>
        </aside>
      </div>
    </div>
  );
}
