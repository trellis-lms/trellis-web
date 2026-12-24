"use client";

import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Link } from "@astryxdesign/core/Link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { ResolvedName } from "@/entities/audit/audit.queries";
import type { AuditTab } from "@/entities/audit/audit.types";
import type { Locale } from "@/i18n/routing";
import { formatDateTimeSeconds } from "@/shared/lib/format";
import { AuditOutcomeBadge } from "./AuditOutcomeBadge";
import { hasAccount, type AuditRow } from "./auditRows";
import { useAuditLabels } from "./useAuditLabels";

type AuditEventDialogProps = {
  row: AuditRow;
  tab: AuditTab;
  names: ReadonlyMap<string, ResolvedName>;
  onClose: () => void;
  onFilterActor: (actorId: string) => void;
  onFilterCorrelation: (correlationId: string) => void;
};

function Fields({ items }: { items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-fg-muted">{label}</dt>
          <dd className="text-sm wrap-anywhere text-fg">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The only place an internal code or id appears: an auditor needs to copy them. */
export function AuditEventDialog({
  row,
  tab,
  names,
  onClose,
  onFilterActor,
  onFilterCorrelation,
}: AuditEventDialogProps) {
  const t = useTranslations("adminAccess.auditLog");
  const locale = useLocale() as Locale;
  const labels = useAuditLabels(names);
  const title = labels.actionLabel(row.action, tab);

  const summary: (readonly [string, ReactNode])[] = [
    [t("columns.when"), formatDateTimeSeconds(row.occurredAt, locale)],
    [t("columns.who"), labels.actorLabel(row)],
    [t("columns.what"), title],
  ];
  if (row.targetType) summary.push([t("columns.target"), labels.targetLabel(row)]);
  if (row.outcome) {
    summary.push([
      t("columns.outcome"),
      <AuditOutcomeBadge key="outcome" outcome={row.outcome} label={labels.outcomeLabel(row.outcome)} />,
    ]);
  }

  const technical: (readonly [string, ReactNode])[] = [
    [
      t("detail.correlationId"),
      <Link
        key="correlation"
        label={t("detail.filterCorrelationNamed", { id: row.correlationId })}
        tooltip={t("detail.filterCorrelation")}
        className="text-left text-fg-brand"
        hasUnderline
        onClick={() => onFilterCorrelation(row.correlationId)}
      >
        {row.correlationId}
      </Link>,
    ],
    [t("detail.actionCode"), row.action],
    [t("detail.actorId"), row.actorId],
    [t("detail.actorType"), row.actorType],
  ];
  if (row.targetType) technical.push([t("detail.targetType"), row.targetType]);
  if (row.targetId) technical.push([t("detail.targetId"), row.targetId]);
  if (row.errorCode) technical.push([t("detail.errorCode"), row.errorCode]);
  if (row.traceId) technical.push([t("detail.traceId"), row.traceId]);
  if (row.eventId) technical.push([t("detail.eventId"), row.eventId]);

  return (
    <Dialog
      isOpen
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogHeader
        title={title}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      />
      <div className="flex flex-col gap-4 p-5">
        <Fields items={summary} />
        {hasAccount(row.actorType) ? (
          <div>
            <Button size="sm" label={t("detail.filterActor")} onClick={() => onFilterActor(row.actorId)} />
          </div>
        ) : null}
        <Collapsible trigger={t("detail.technical")} defaultIsOpen={false}>
          <div className="pt-3">
            <Fields items={technical} />
          </div>
        </Collapsible>
      </div>
    </Dialog>
  );
}
