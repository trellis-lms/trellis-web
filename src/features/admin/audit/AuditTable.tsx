"use client";

import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table, pixel, proportional, type TableColumn } from "@astryxdesign/core/Table";
import { useLocale, useTranslations } from "next-intl";
import { AUDIT_TABS } from "@/entities/audit/audit.constants";
import type { ResolvedName } from "@/entities/audit/audit.queries";
import type { AuditTab } from "@/entities/audit/audit.types";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { userRowLink } from "../users/userRowLink";
import { AuditOutcomeBadge } from "./AuditOutcomeBadge";
import type { AuditRow } from "./auditRows";
import { useAuditLabels } from "./useAuditLabels";

const ROW_ID_KEY = "key";
const WRAP_CELLS = "wrap";
const WHEN_COLUMN_WIDTH_PX = 190;
const OUTCOME_COLUMN_WIDTH_PX = 130;
const TEXT_COLUMN_MIN_WIDTH_PX = 160;

export function AuditTable({
  rows,
  tab,
  names,
  onOpen,
}: {
  rows: readonly AuditRow[];
  tab: AuditTab;
  names: ReadonlyMap<string, ResolvedName>;
  onOpen: (row: AuditRow) => void;
}) {
  const t = useTranslations("adminAccess.auditLog");
  const locale = useLocale() as Locale;
  const labels = useAuditLabels(names);
  const text = proportional(1, { minWidth: TEXT_COLUMN_MIN_WIDTH_PX });

  const columns: TableColumn<AuditRow>[] = [
    {
      key: "occurredAt",
      header: t("columns.when"),
      width: pixel(WHEN_COLUMN_WIDTH_PX),
      renderCell: (row) => formatDateTime(row.occurredAt, locale),
    },
    { key: "actorId", header: t("columns.who"), width: text, renderCell: (row) => labels.actorLabel(row) },
    {
      key: "action",
      header: t("columns.what"),
      width: text,
      renderCell: (row) => {
        const action = labels.actionLabel(row.action, tab);
        return (
          <Link
            label={t("openDetail", { action })}
            className="text-left text-fg-brand"
            onClick={() => onOpen(row)}
          >
            {action}
          </Link>
        );
      },
    },
    tab === AUDIT_TABS.SECURITY
      ? {
          key: "outcome",
          header: t("columns.outcome"),
          width: pixel(OUTCOME_COLUMN_WIDTH_PX),
          renderCell: (row) =>
            row.outcome ? (
              <AuditOutcomeBadge outcome={row.outcome} label={labels.outcomeLabel(row.outcome)} />
            ) : null,
        }
      : {
          key: "targetType",
          header: t("columns.target"),
          width: text,
          renderCell: (row) => labels.targetLabel(row),
        },
  ];

  return (
    <div className="overflow-hidden rounded-card border border-border">
      {/* Four columns do not fit a phone, and what happened must not be the part scrolled away. */}
      <div className="sm:hidden">
        <List hasDividers>
          {rows.map((row) => (
            <ListItem
              key={row.key}
              label={labels.actionLabel(row.action, tab)}
              description={
                <span className="whitespace-normal">
                  {[
                    labels.actorLabel(row),
                    ...(row.targetType ? [labels.targetLabel(row)] : []),
                    formatDateTime(row.occurredAt, locale),
                  ].join(" · ")}
                </span>
              }
              endContent={
                row.outcome ? (
                  <AuditOutcomeBadge outcome={row.outcome} label={labels.outcomeLabel(row.outcome)} />
                ) : undefined
              }
              onClick={() => onOpen(row)}
            />
          ))}
        </List>
      </div>
      <div className="hidden sm:block">
        <Table
          data={[...rows]}
          columns={columns}
          idKey={ROW_ID_KEY}
          hasHover
          textOverflow={WRAP_CELLS}
          plugins={{ rowLink: userRowLink(onOpen) }}
        />
      </div>
    </div>
  );
}
