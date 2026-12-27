"use client";
import { GUIDE_ROLES } from "@/entities/guides/guides.constants";
import { TOUR_STEP_IDS, TOUR_TARGETS } from "@/features/onboarding/shared/onboarding.constants";
import { TourLink } from "@/features/onboarding/shared/TourLink";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { QUESTION_BANK_ERROR_MESSAGES } from "@/entities/questionBank/questionBank.constants";
import { useExams } from "@/entities/questionBank/questionBank.queries";
import { tileTone } from "@/features/learning/shared/tileTone";
import { Link } from "@/i18n/navigation";
import { isRoundsMocked } from "@/mocks/domains";
import { getApiErrorMessage } from "@/shared/api/errors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { ClipboardCheck, PenLine } from "@/ui/icons/lucide";
import { EXAM_AREA_VIEWS, ExamAreaSwitch } from "../sharing/ExamAreaSwitch";
import { useCursorPages } from "@/shared/hooks/useCursorPages";
import { CursorPager } from "@/shared/pagination/CursorPager";

const SKELETON_CARDS = 3;

/** The teacher's exams on the server, newest first. */
export function LiveExamListPage() {
  const t = useTranslations("instructor.exams"),
    tLive = useTranslations("instructor.live"),
    tRounds = useTranslations("examRounds.list"),
    tRoot = useTranslations();
  const exams = useExams();
  const pager = useCursorPages(exams);
  const items = pager.items ?? [];
  const compose = (
    <span id={TOUR_TARGETS.EXAM}>
      <Button
        variant="primary"
        icon={<Icon icon={PenLine} size="sm" />}
        label={t("compose")}
        href={STUDIO_ROUTES.studioAssessmentFromText}
      />
    </span>
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl min-w-0">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm text-fg-muted">{tLive("examsDescription")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isRoundsMocked() ? null : (
            <Button variant="secondary" label={tRounds("title")} href={STUDIO_ROUTES.studioSessions} />
          )}
          {items.length ? compose : null}
        </div>
      </header>
      <ExamAreaSwitch current={EXAM_AREA_VIEWS.MINE} />
      {exams.error ? (
        <div role="alert" className="flex flex-col items-start gap-2 rounded-control bg-danger-subtle p-3">
          <p className="text-sm text-danger">
            {getApiErrorMessage(exams.error, tRoot, { codeMessages: QUESTION_BANK_ERROR_MESSAGES })}
          </p>
          <Button
            variant="secondary"
            size="sm"
            label={tLive("retry")}
            isLoading={exams.isFetching}
            onClick={() => void exams.refetch()}
          />
        </div>
      ) : null}
      {exams.isPending ? (
        <div role="status" aria-label={tLive("loading")} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: SKELETON_CARDS }, (_, slot) => (
            <Skeleton key={slot} height={96} />
          ))}
        </div>
      ) : null}
      {items.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((exam) => (
            <li key={exam.id} className="min-w-0">
              <Link
                href={STUDIO_ROUTES.studioExam(exam.id)}
                className="group flex h-full min-w-0 items-start gap-3 rounded-card border border-border bg-surface p-5 transition-colors duration-fast hover:border-border-strong"
              >
                <span
                  className={`flex size-11 shrink-0 items-center justify-center rounded-control ${tileTone(exam.id)}`}
                >
                  <Icon icon={ClipboardCheck} size="md" color="primary" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold break-words group-hover:underline">{exam.title}</span>
                  <span className="mt-1 block text-xs text-fg-muted">
                    {t("meta", {
                      questions: exam.questionCount ?? 0,
                      points: exam.totalPoints,
                      version: exam.revision ?? 1,
                    })}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : exams.isSuccess ? (
        <EmptyState
          title={t("emptyTitle")}
          description={tLive("examsEmptyNote")}
          actions={
            <span className="flex flex-wrap items-center justify-center gap-2">
              {compose}
              <TourLink role={GUIDE_ROLES.TEACHER} stepId={TOUR_STEP_IDS.EXAM} />
            </span>
          }
        />
      ) : null}
      <CursorPager pager={pager} />
    </div>
  );
}
