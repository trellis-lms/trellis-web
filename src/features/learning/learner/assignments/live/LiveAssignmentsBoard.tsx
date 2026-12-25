"use client";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { ASSIGNMENT_GROUPS, ASSIGNMENT_KINDS } from "@/entities/examRounds/examRounds.constants";
import { useMyAssignmentCounts, useMyAssignments } from "@/entities/examRounds/examRounds.queries";
import type {
  AssignmentCounts,
  AssignmentGroup,
  AssignmentItem,
} from "@/entities/examRounds/examRounds.types";
import { Link } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { useOpenDocument } from "@/shared/hooks/useOpenDocument";
import { CursorPager } from "@/shared/pagination/CursorPager";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ChevronRight } from "@/ui/icons/lucide";
import { AssignmentStatusBadges } from "./AssignmentStatusBadges";
import { useAssignmentTiming } from "./useAssignmentTiming";

const SKELETON_ROWS = 3;
/** Each part of the board, with the count the server gives for it. */
const SECTIONS = [
  { key: "toDo", group: ASSIGNMENT_GROUPS.TO_DO },
  { key: "again", group: ASSIGNMENT_GROUPS.AGAIN },
  { key: "upcoming", group: ASSIGNMENT_GROUPS.UPCOMING },
  { key: "done", group: ASSIGNMENT_GROUPS.DONE },
] as const satisfies readonly { key: keyof AssignmentCounts; group: AssignmentGroup }[];

/** The exams and video lessons given to the signed-in student, grouped by what there is to do with them. */
export function LiveAssignmentsBoard() {
  const t = useTranslations("examRounds"),
    tRoot = useTranslations();
  const counts = useMyAssignmentCounts();
  const shown = SECTIONS.filter(({ key }) => (counts.data?.[key] ?? 0) > 0);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold">{t("student.title")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("student.intro")}</p>
      </header>
      {counts.isPending ? (
        <Rows />
      ) : !counts.data ? (
        <ErrorState
          title={t("common.loadFailed")}
          description={getApiErrorMessage(counts.error, tRoot)}
          retryLabel={t("common.retry")}
          onRetry={() => void counts.refetch()}
        />
      ) : shown.length ? (
        shown.map(({ key, group }) => <Section key={key} sectionKey={key} group={group} />)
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

function Rows() {
  const t = useTranslations("examRounds.common");
  return (
    <div role="status" aria-label={t("loading")} className="flex flex-col gap-2">
      {Array.from({ length: SKELETON_ROWS }, (_, slot) => (
        <Skeleton key={slot} height={88} />
      ))}
    </div>
  );
}

/** One part of the board, a page at a time. */
function Section({ sectionKey, group }: { sectionKey: keyof AssignmentCounts; group: AssignmentGroup }) {
  const t = useTranslations("examRounds"),
    tRoot = useTranslations();
  const lines = useMyAssignments(group);
  const pager = useCursorPages(lines);
  const id = `assignments-${sectionKey}`;
  return (
    <section className="min-w-0 space-y-3" aria-labelledby={id}>
      <h2 id={id} className="text-lg font-semibold">
        {t(`student.sections.${sectionKey}`)}
      </h2>
      {lines.isPending ? (
        <Rows />
      ) : !lines.data ? (
        <ErrorState
          title={t("common.loadFailed")}
          description={getApiErrorMessage(lines.error, tRoot)}
          retryLabel={t("common.retry")}
          onRetry={() => void lines.refetch()}
        />
      ) : (
        <>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {(pager.items ?? []).map((item) => (
              <li key={`${item.kind}:${item.id}`}>
                <Row item={item} />
              </li>
            ))}
          </ul>
          <CursorPager pager={pager} />
        </>
      )}
    </section>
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
