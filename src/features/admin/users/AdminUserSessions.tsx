"use client";

import { Pagination } from "@astryxdesign/core/Pagination";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { useAdminUserSessions } from "@/entities/identityAdmin/users/adminUsers.queries";
import type { AdminUserDetail } from "@/entities/identityAdmin/users/adminUsers.types";
import { getApiErrorMessage } from "@/shared/api/errors";
import { formatDateTime } from "@/shared/lib/format";
import { ErrorState } from "@/ui/feedback/ErrorState";

type Props = {
  user: AdminUserDetail;
  onRevoke: (sessionId: string) => void;
};

/** The sign-ins of one account, newest first: active or ended, and why an ended one ended. */
export function AdminUserSessions({ user, onRevoke }: Props) {
  const t = useTranslations("adminAccess.userDirectory");
  const tAll = useTranslations();
  const locale = useLocale();
  const { can } = useCan();
  const sessions = useAdminUserSessions(user.id);
  const pager = useCursorPages(sessions);
  const items = pager.items;
  const canManage = can(PERMISSIONS.USER_MANAGE);

  if (sessions.isPending) {
    return (
      <div aria-busy className="flex flex-col gap-3">
        <Skeleton className="h-20 w-full rounded-card" />
        <Skeleton className="h-20 w-full rounded-card" />
      </div>
    );
  }
  if (sessions.isError) {
    return (
      <ErrorState
        title={t("sessions.errorTitle")}
        description={getApiErrorMessage(sessions.error, tAll)}
        retryLabel={tAll("common.actions.retry")}
        onRetry={() => void sessions.refetch()}
      />
    );
  }
  if (!items?.length) {
    return <EmptyState title={t("sessions.emptyTitle")} description={t("sessions.emptyDescription")} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-fg-muted">{t("sessions.description")}</p>
      <ul className="flex flex-col gap-3">
        {items.map((session) => (
          <li
            key={session.id}
            className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-sm font-medium break-all text-fg">
                {session.userAgent ?? t("sessions.unknownDevice")}
              </p>
              {session.clientIp ? (
                <p className="text-xs text-fg-muted">{t("sessions.address", { ip: session.clientIp })}</p>
              ) : null}
              <p className="text-xs text-fg-muted">
                {t("sessions.startedAt", { date: formatDateTime(session.createdAt, locale) })}
              </p>
              {!session.active ? (
                <p className="text-xs text-fg-muted">
                  {session.endedAt
                    ? t("sessions.endedAt", { date: formatDateTime(session.endedAt, locale) })
                    : null}
                  {session.endReason ? ` · ${t(`endReason.${session.endReason}`)}` : null}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Badge
                variant={session.active ? "success" : "neutral"}
                label={t(session.active ? "sessions.active" : "sessions.ended")}
              />
              {session.active && canManage ? (
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("actions.revokeSession")}
                  onClick={() => onRevoke(session.id)}
                />
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <div className="flex justify-center">
        {pager.totalPages > 1 ? (
          <Pagination
            size="sm"
            label={tAll("shell.pagination")}
            page={pager.page}
            totalPages={pager.totalPages}
            isDisabled={pager.isLoading}
            onChange={(page) => void pager.goTo(page)}
          />
        ) : null}
      </div>
    </div>
  );
}
