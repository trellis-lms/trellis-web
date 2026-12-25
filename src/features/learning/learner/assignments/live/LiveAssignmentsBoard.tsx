"use client";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ASSIGNMENT_KINDS, ASSIGNMENT_STATUS } from "@/entities/examRounds/examRounds.constants";
import { useMyAssignments } from "@/entities/examRounds/examRounds.queries";
import type { AssignmentItem, AssignmentStatus } from "@/entities/examRounds/examRounds.types";
import { canTakeAgain } from "@/entities/examRounds/examRounds.utils";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ChevronRight } from "@/ui/icons/lucide";
import { AssignmentStatusBadges } from "./AssignmentStatusBadges";
import { useAssignmentTiming } from "./useAssignmentTiming";

const SKELETON_ROWS = 3;
const hasStatus =
  (...statuses: AssignmentStatus[]) =>
  (item: AssignmentItem) =>
    statuses.includes(item.status) && !canTakeAgain(item);
const SECTIONS = [
  { key: "toDo", holds: hasStatus(ASSIGNMENT_STATUS.IN_PROGRESS, ASSIGNMENT_STATUS.TO_DO) },
  { key: "again", holds: canTakeAgain },
  { key: "upcoming", holds: hasStatus(ASSIGNMENT_STATUS.UPCOMING) },
  { key: "done", holds: hasStatus(ASSIGNMENT_STATUS.HANDED_IN, ASSIGNMENT_STATUS.MISSED) },
] as const;

/** The exams and video lessons given to the signed-in student, grouped by what there is to do with them. */
export function LiveAssignmentsBoard() {
  const t = useTranslations("examRounds"),
    tRoot = useTranslations();
  const assignments = useMyAssignments();
  const items = assignments.data?.items ?? [];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold">{t("student.title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("student.intro")}</p>
      </header>
      {assignments.isPending ? (
        <div role="status" aria-label={t("common.loading")} className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROWS }, (_, slot) => (
            <Skeleton key={slot} height={88} />
          ))}
        </div>
      ) : assignments.isError && !assignments.data ? (
        <ErrorState
          title={t("common.loadFailed")}
          description={getApiErrorMessage(assignments.error, tRoot)}
          retryLabel={t("common.retry")}
          onRetry={() => void assignments.refetch()}
        />
      ) : items.length ? (
        SECTIONS.map(({ key, holds }) => {
          const rows = items.filter(holds);
          return rows.length ? (
            <section key={key} className="min-w-0 space-y-3" aria-labelledby={`assignments-${key}`}>
              <h2 id={`assignments-${key}`} className="text-lg font-semibold">
                {t(`student.sections.${key}`)}
              </h2>
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {rows.map((item) => (
                  <li key={`${item.kind}:${item.id}`}>
                    <Row item={item} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null;
        })
      ) : (
        <EmptyState
          title={t("student.emptyTitle")}
          description={t("student.emptyNote")}
          actions={
            <Button variant="secondary" label={t("student.myClasses")} href={LEARNING_ROUTES.myClasses} />
          }
        />
      )}
    </div>
  );
}

function Row({ item }: { item: AssignmentItem }) {
  const t = useTranslations("examRounds.student"),
    timing = useAssignmentTiming(),
    { onLinkClick } = useOpenDocument();
  const isVideo = item.kind === ASSIGNMENT_KINDS.VIDEO;
  const href = isVideo ? LEARNING_ROUTES.videoAssignment(item.id) : LEARNING_ROUTES.assignment(item.id);
  return (
    <Link
      href={href}
      onClick={isVideo ? onLinkClick(href) : undefined}
      className="flex min-w-0 items-center gap-3 px-4 py-4 transition-colors duration-fast hover:bg-surface-hover"
    >
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex flex-wrap items-center gap-2">
          <AssignmentStatusBadges item={item} />
        </span>
        <span className="block font-semibold break-words">{item.name}</span>
        <span className="block text-xs break-words text-fg-muted">
          {[t(`kinds.${item.kind}`), item.className, timing(item)].filter(Boolean).join(" · ")}
        </span>
      </span>
      {item.score !== undefined && item.maxScore !== undefined ? (
        <PaperScore score={item.score} maximum={item.maxScore} className="shrink-0 text-sm" />
      ) : null}
      <Icon icon={ChevronRight} size="sm" color="secondary" />
    </Link>
  );
}
