"use client";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { SESSION_PANELS } from "@/entities/instructor/sessions/assessmentSession.constants";
import type { QuizStanding, RosterStatus } from "@/entities/instructor/videoLessons/videoLessons.constants";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import type { CursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { Bell, ChevronRight, FileText } from "@/ui/icons/lucide";
import { PANEL_CLASS, QUIZ_LABELS, ROSTER_BADGES, ROSTER_PAGE_SIZE } from "./videoLessonDetail.constants";

/** Fixed tracks, so every figure sits under its heading whatever a row holds. */
const ROW_GRID = "sm:grid sm:grid-cols-(--roster-columns) sm:items-center sm:gap-x-2";
const FIGURE_CLASS = "hidden text-center text-sm tabular-nums sm:block";
const rosterColumns = (figures: number) =>
  ({ "--roster-columns": `minmax(0,1fr) repeat(${figures},3.5rem) 8.5rem 1rem` }) as CSSProperties;

export type RosterRow = {
  id: string;
  name: string;
  /** When the student last worked on it, or which class they are in, already in words. */
  note: string;
  status: RosterStatus;
  quiz: QuizStanding;
  /** One per column, in the same order. */
  figures: readonly string[];
  /** Nothing done yet: a phone then leaves the figures out. */
  isUntouched: boolean;
};

type Props = {
  columns: readonly { key: string; label: string }[];
  /** With `pager`, the page on screen; without, every row, paged here. */
  rows: readonly RosterRow[];
  /** Every student of the assignment, whatever the page or search shows. */
  total: number;
  /** Search and filters, under the title. */
  toolbar?: ReactNode;
  /** The server's pages, when it pages the rows itself. */
  pager?: Omit<CursorPages<unknown>, "items"> | undefined;
  /** What an empty list says; by default that the assignment has no students. */
  emptyText?: string | undefined;
  quiz: { id: string; name: string } | undefined;
  /** Students a reminder would reach now; none hides the button. */
  remindCount: number;
  onRemind: () => void;
  onOpen: (studentId: string) => void;
};

/** Every student of the assignment by name. A row opens what that student did. */
export function RosterView({
  columns,
  rows,
  total,
  toolbar,
  pager,
  emptyText,
  quiz,
  remindCount,
  onRemind,
  onOpen,
}: Props) {
  const t = useTranslations("videoLessons.detail"),
    tStatus = useTranslations("videoLessons.rosterStatus"),
    tRemind = useTranslations("teaching.remind");
  const renderRows = (page: readonly RosterRow[]) => (
    <ul className="divide-y divide-border">
      {page.map((row) => {
        const quizLabel = QUIZ_LABELS[row.quiz];
        const badge = <Badge variant={ROSTER_BADGES[row.status]} label={tStatus(row.status)} />;
        return (
          <li key={row.id}>
            <button
              type="button"
              onClick={() => onOpen(row.id)}
              className={`w-full px-4 py-3 text-left transition-colors duration-fast hover:bg-surface-hover ${ROW_GRID}`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Avatar name={row.name} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium break-words">{row.name}</span>
                  <span className="block text-xs break-words text-fg-muted">
                    {[row.note, quizLabel ? t(quizLabel) : ""].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 sm:hidden">{badge}</span>
              </span>
              {columns.map(({ key, label }, index) => (
                <span key={key} className={FIGURE_CLASS}>
                  <span className="sr-only">{label} </span>
                  {row.figures[index]}
                </span>
              ))}
              <span className="hidden sm:block">{badge}</span>
              <span className="hidden text-fg-muted sm:block">
                <Icon icon={ChevronRight} size="sm" />
              </span>
              {row.isUntouched ? null : (
                <span className="mt-2 grid auto-cols-fr grid-flow-col gap-2 text-center text-xs sm:hidden">
                  {columns.map(({ key, label }, index) => (
                    <span key={key} className="flex flex-col rounded-control bg-surface-sunken px-1 py-1.5">
                      <span className="font-semibold tabular-nums">{row.figures[index]}</span>
                      <span className="text-fg-muted">{label}</span>
                    </span>
                  ))}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
  return (
    <section
      className={`${PANEL_CLASS} flex flex-col`}
      style={rosterColumns(columns.length)}
      aria-labelledby="lesson-roster"
    >
      <header className="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 id="lesson-roster" className="font-semibold">
          {t("rosterTitle", { count: total })}
        </h2>
        {remindCount ? (
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon icon={Bell} size="sm" />}
            label={tRemind("open", { count: remindCount })}
            onClick={onRemind}
          />
        ) : null}
      </header>
      {toolbar ? <div className="border-b border-border px-4 py-3">{toolbar}</div> : null}
      {rows.length ? (
        <>
          <div
            aria-hidden
            className={`hidden border-b border-border bg-surface-sunken px-4 py-2 text-xs text-fg-muted ${ROW_GRID}`}
          >
            <span>{t("columns.student")}</span>
            {columns.map(({ key, label }) => (
              <span key={key} className="text-center">
                {label}
              </span>
            ))}
            <span>{t("columns.status")}</span>
          </div>
          {pager ? (
            <>
              {renderRows(rows)}
              <div className="px-4 py-3 empty:hidden">
                <CursorPager pager={pager} />
              </div>
            </>
          ) : (
            <PagedList items={rows} pageSize={ROSTER_PAGE_SIZE}>
              {renderRows}
            </PagedList>
          )}
        </>
      ) : (
        <p className="px-4 py-6 text-sm text-fg-muted">{emptyText ?? t("noStudents")}</p>
      )}
      {quiz ? (
        <p className="mt-auto flex min-w-0 items-center gap-2 border-t border-border px-4 py-3 text-sm">
          <Icon icon={FileText} size="sm" color="secondary" />
          <span className="shrink-0 text-fg-muted">{t("quiz")}</span>
          <Link
            href={STUDIO_ROUTES.studioSession(quiz.id, SESSION_PANELS.RESULTS)}
            className="min-w-0 truncate font-medium text-fg-brand hover:underline"
          >
            {quiz.name}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
