"use client";

import { Button } from "@astryxdesign/core/Button";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useLocale, useTranslations } from "next-intl";
import { AUDIT_AGGREGATE_MAINTENANCE, AUDIT_RECENT_SIZE, AUDIT_TABS } from "@/entities/audit/audit.constants";
import { useAccountNames, useAuditEvents } from "@/entities/audit/audit.queries";
import { toAuditSearchString } from "@/entities/audit/audit.utils";
import type { Locale } from "@/i18n/routing";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { formatDateTime } from "@/shared/lib/format";
import { accountIdsOf, toAuditRow } from "./auditRows";
import { useAuditLabels } from "./useAuditLabels";

const HISTORY_HREF = `${ADMIN_ROUTES.audit}?${toAuditSearchString({
  tab: AUDIT_TABS.ACTIVITY,
  type: AUDIT_AGGREGATE_MAINTENANCE,
})}`;

/** The latest changes to maintenance mode; the caller renders it only with `platform.audit:read`. */
export function AuditHistorySection() {
  const t = useTranslations("adminAccess.auditLog");
  const tAll = useTranslations();
  const locale = useLocale() as Locale;
  const events = useAuditEvents({ aggregateType: AUDIT_AGGREGATE_MAINTENANCE }, true, AUDIT_RECENT_SIZE);
  const rows = events.data?.pages[0]?.items.map(toAuditRow);
  const { names } = useAccountNames(rows ? accountIdsOf(rows) : []);
  const labels = useAuditLabels(names);

  return (
    <section className="mt-8 flex flex-col gap-3">
      <h2 className="text-base font-semibold text-fg">{t("history.title")}</h2>
      {events.isPending ? (
        <Skeleton className="h-20 w-full rounded-control" />
      ) : events.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-danger">
          <span>{getApiErrorMessage(events.error, tAll)}</span>
          <Button size="sm" label={tAll("common.actions.retry")} onClick={() => void events.refetch()} />
        </div>
      ) : rows?.length ? (
        <>
          <ul className="divide-y divide-border rounded-card border border-border">
            {rows.map((row) => (
              <li key={row.key} className="flex flex-wrap justify-between gap-2 p-3 text-sm">
                <span className="text-fg">
                  {t("history.entry", {
                    actor: labels.actorLabel(row),
                    action: labels.actionLabel(row.action, AUDIT_TABS.ACTIVITY),
                  })}
                </span>
                <span className="text-fg-muted">{formatDateTime(row.occurredAt, locale)}</span>
              </li>
            ))}
          </ul>
          <div>
            <Button size="sm" variant="ghost" label={t("history.viewAll")} href={HISTORY_HREF} />
          </div>
        </>
      ) : (
        <p className="text-sm text-fg-muted">{t("history.empty")}</p>
      )}
    </section>
  );
}
