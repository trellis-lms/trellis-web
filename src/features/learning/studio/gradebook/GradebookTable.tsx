"use client";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { pixel, proportional, Table, type TableColumn } from "@astryxdesign/core/Table";
import { GRADEBOOK_STATUS as S } from "@/entities/instructor/gradebook/gradebook.constants";
import type { GradebookRow } from "@/entities/instructor/gradebook/gradebook.types";
import type { Locale } from "@/i18n/routing";
import { isRoundsMocked } from "@/mocks/domains";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";

const ROW_ID = "key";
const MARKING_BADGES = {
  [S.TO_MARK]: "info",
  [S.READY]: "neutral",
  [S.RELEASED]: "success",
  [S.CHANGED]: "warning",
} as const;
const STATUS_WIDTH = 130;
const TIME_WIDTH = 170;
const SCORE_WIDTH = 100;
const ACTION_WIDTH = 110;

/** One line per student and exam; on a phone each line is a small block instead of a table. */
export function GradebookTable({ rows }: { rows: readonly GradebookRow[] }) {
  const t = useTranslations("gradebook"),
    locale = useLocale() as Locale;
  const handedIn = (row: GradebookRow) => (row.handedInAt ? formatDateTime(row.handedInAt, locale) : null);
  const columns: TableColumn<GradebookRow>[] = [
    {
      key: "name",
      header: t("columns.student"),
      width: proportional(1),
      renderCell: (row) => <Student row={row} />,
    },
    {
      key: "exam",
      header: t("columns.exam"),
      width: proportional(1.2),
      renderCell: (row) => (
        <span className="flex min-w-0 flex-col">
          <span className="break-words whitespace-normal">{row.exam}</span>
          <span className="truncate text-xs text-fg-muted">{row.className ?? t("linkClass")}</span>
        </span>
      ),
    },
    {
      key: "handIn",
      header: t("columns.status"),
      width: pixel(STATUS_WIDTH),
      renderCell: (row) => <RowBadges row={row} />,
    },
    {
      key: "handedInAt",
      header: t("columns.handedInAt"),
      width: pixel(TIME_WIDTH),
      renderCell: (row) => <span className="whitespace-nowrap text-fg-muted">{handedIn(row)}</span>,
    },
    {
      key: "score",
      header: t("columns.scoreOfTen"),
      width: pixel(SCORE_WIDTH),
      renderCell: (row) => <Score row={row} />,
    },
    {
      key: "paper",
      header: t("columns.action"),
      width: pixel(ACTION_WIDTH),
      renderCell: (row) => <OpenPaper row={row} />,
    },
  ];
  return (
    <section className="overflow-hidden rounded-card border border-border bg-surface">
      <ul className="divide-y divide-border lg:hidden">
        {rows.map((row) => (
          <li key={row.key} className="flex min-w-0 flex-col gap-2 p-4">
            <span className="flex min-w-0 items-start justify-between gap-3">
              <Student row={row} />
              <Score row={row} />
            </span>
            <span className="text-sm break-words">{row.exam}</span>
            <span className="text-xs text-fg-muted">
              {[row.className ?? t("linkClass"), handedIn(row)].filter(Boolean).join(" · ")}
            </span>
            <span className="flex flex-wrap items-center justify-between gap-2">
              <RowBadges row={row} />
              <OpenPaper row={row} />
            </span>
          </li>
        ))}
      </ul>
      <span className="hidden lg:block">
        <Table data={[...rows]} columns={columns} idKey={ROW_ID} hasHover />
      </span>
    </section>
  );
}

function Student({ row }: { row: GradebookRow }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate font-medium">{row.name}</span>
      <span className="truncate text-xs text-fg-muted">{row.email}</span>
    </span>
  );
}

/** Out of ten, as the filters and the file have it, with the exam's own points under it. */
function Score({ row }: { row: GradebookRow }) {
  const t = useTranslations("gradebook"),
    locale = useLocale() as Locale;
  return row.score === null || row.scoreOfTen === null ? null : (
    <span className="flex shrink-0 flex-col whitespace-nowrap tabular-nums">
      <span className="font-semibold">{formatNumber(row.scoreOfTen, locale)}</span>
      <span className="text-xs text-fg-muted">
        {t("score", { score: formatNumber(row.score, locale), maximum: formatNumber(row.maximum, locale) })}
      </span>
    </span>
  );
}

/** How the paper came in, then where its marking stands. */
function RowBadges({ row }: { row: GradebookRow }) {
  const t = useTranslations("gradebook");
  return (
    <span className="flex flex-wrap gap-1">
      {row.handIn === S.HANDED_IN ? null : (
        <Badge variant={row.handIn === S.LATE ? "warning" : "neutral"} label={t(`status.${row.handIn}`)} />
      )}
      {row.marking ? (
        <Badge variant={MARKING_BADGES[row.marking]} label={t(`status.${row.marking}`)} />
      ) : null}
    </span>
  );
}

function paperHref(row: GradebookRow, paper: NonNullable<GradebookRow["paper"]>) {
  if (!isRoundsMocked()) return STUDIO_ROUTES.studioPaper(paper.attemptId);
  return paper.isStandalone
    ? STUDIO_ROUTES.studioSessionPaper(row.roundId, paper.attemptId)
    : STUDIO_ROUTES.studioAttemptReview(paper.attemptId);
}

function OpenPaper({ row }: { row: GradebookRow }) {
  const t = useTranslations("gradebook");
  return row.paper ? (
    <Button
      size="sm"
      variant="ghost"
      label={t("openPaper")}
      aria-label={t("openPaperOf", { name: row.name })}
      href={paperHref(row, row.paper)}
    />
  ) : null;
}
