"use client";

import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { proportional, Table, type TableColumn } from "@astryxdesign/core/Table";
import {
  NOTIFICATION_STATUSES,
  type NotificationAudience,
  type NotificationSeverity,
  type NotificationStatus,
} from "@/entities/notification/notification.constants";
import { formatDate } from "@/shared/lib/format";
import {
  NOTICE_ACTIONS,
  NOTICE_COLUMNS,
  NOTICE_ROW_ID,
  NOTICE_TEXT_MIN_WIDTH,
  NOTICE_TITLE_MIN_WIDTH,
} from "./adminNotices.constants";
import { NoticeStatusBadge } from "./NoticeStatusBadge";
import { NotificationSeverityBadge } from "./NotificationSeverityBadge";

/** A table row: a plain object type, because Astryx's `Table` needs an index signature. */
export type NoticeRow = {
  code: string;
  title: string;
  status: NotificationStatus;
  severity: NotificationSeverity;
  audience: NotificationAudience;
  createdAt: string;
  publishedAt: string | undefined;
};

type Props = {
  rows: NoticeRow[];
  canManage: boolean;
  onEdit: (row: NoticeRow) => void;
  onAction: (kind: typeof NOTICE_ACTIONS.PUBLISH | typeof NOTICE_ACTIONS.ARCHIVE, row: NoticeRow) => void;
};

/** Its own chunk: the table is not needed until the first page of rows has arrived. */
export function NoticeTable({ rows, canManage, onEdit, onAction }: Props) {
  const t = useTranslations("notification.admin");
  const locale = useLocale();
  const columns: TableColumn<NoticeRow>[] = [
    {
      key: NOTICE_COLUMNS.TITLE,
      header: t("columns.title"),
      width: proportional(3, { minWidth: NOTICE_TITLE_MIN_WIDTH }),
    },
    {
      key: NOTICE_COLUMNS.STATUS,
      header: t("columns.status"),
      width: proportional(1),
      renderCell: (row) => <NoticeStatusBadge status={row.status} />,
    },
    {
      key: NOTICE_COLUMNS.SEVERITY,
      header: t("columns.severity"),
      width: proportional(1),
      renderCell: (row) => <NotificationSeverityBadge severity={row.severity} />,
    },
    {
      key: NOTICE_COLUMNS.AUDIENCE,
      header: t("columns.audience"),
      width: proportional(1, { minWidth: NOTICE_TEXT_MIN_WIDTH }),
      renderCell: (row) => t(`audience.${row.audience}`),
    },
    {
      key: NOTICE_COLUMNS.CREATED_AT,
      header: t("columns.createdAt"),
      width: proportional(1, { minWidth: NOTICE_TEXT_MIN_WIDTH }),
      renderCell: (row) => formatDate(row.createdAt, locale),
    },
    {
      key: NOTICE_COLUMNS.PUBLISHED_AT,
      header: t("columns.publishedAt"),
      width: proportional(1, { minWidth: NOTICE_TEXT_MIN_WIDTH }),
      renderCell: (row) => (row.publishedAt ? formatDate(row.publishedAt, locale) : t("notPosted")),
    },
    {
      key: NOTICE_COLUMNS.ACTIONS,
      header: t("columns.actions"),
      width: proportional(2),
      renderCell: (row) => <RowActions row={row} canManage={canManage} onEdit={onEdit} onAction={onAction} />,
    },
  ];

  return (
    <>
      {/* A table needs about 900px; a phone gets one readable block per notice instead. */}
      <ul className="divide-y divide-border sm:hidden">
        {rows.map((row) => (
          <li key={row.code} className="flex min-w-0 flex-col gap-2 p-4">
            <span className="font-medium break-words">{row.title}</span>
            <span className="flex flex-wrap items-center gap-2 text-sm text-fg-muted">
              <NoticeStatusBadge status={row.status} />
              <NotificationSeverityBadge severity={row.severity} />
              <span>{t(`audience.${row.audience}`)}</span>
            </span>
            <span className="text-sm text-fg-muted">
              {row.publishedAt
                ? t("postedOn", { date: formatDate(row.publishedAt, locale) })
                : t("writtenOn", { date: formatDate(row.createdAt, locale) })}
            </span>
            <RowActions row={row} canManage={canManage} onEdit={onEdit} onAction={onAction} />
          </li>
        ))}
      </ul>
      <span className="hidden sm:block">
        <Table data={rows} columns={columns} idKey={NOTICE_ROW_ID} hasHover />
      </span>
    </>
  );
}

function RowActions({ row, canManage, onEdit, onAction }: { row: NoticeRow } & Omit<Props, "rows">) {
  const t = useTranslations("notification.admin");
  return canManage ? (
    <span className="flex flex-wrap gap-1">
      {row.status !== NOTIFICATION_STATUSES.ARCHIVED ? (
        <Button variant="ghost" size="sm" label={t("actions.edit")} onClick={() => onEdit(row)} />
      ) : null}
      {row.status !== NOTIFICATION_STATUSES.PUBLISHED ? (
        <Button
          variant="ghost"
          size="sm"
          label={t("actions.publish")}
          onClick={() => onAction(NOTICE_ACTIONS.PUBLISH, row)}
        />
      ) : null}
      {row.status === NOTIFICATION_STATUSES.PUBLISHED ? (
        <Button
          variant="ghost"
          size="sm"
          label={t("actions.archive")}
          onClick={() => onAction(NOTICE_ACTIONS.ARCHIVE, row)}
        />
      ) : null}
    </span>
  ) : null;
}
