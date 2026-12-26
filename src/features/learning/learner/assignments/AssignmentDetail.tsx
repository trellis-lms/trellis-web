"use client";
import { ReturnButton } from "@/features/learning/shared/navigation/ReturnButton";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { formatDateTime } from "@/shared/lib/format";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { CalendarClock, Clapperboard, Clock, FileText, RotateCcw, Target, Timer } from "@/ui/icons/lucide";
import { LEARNER_ROUND_STATUSES as STATUS } from "@/entities/learning/assessment/learnerRounds.constants";
import { useOptionalAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { useOptionalInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { useLearnerRounds } from "./useLearnerRounds";
import { TrailName } from "@/shared/navigation/TrailName";

const Runtime = dynamic(() =>
  import("@/features/learning/shared/assessment/LearnerAssessmentRuntime").then(
    (module) => module.LearnerAssessmentRuntime,
  ),
);

const STATUS_BADGES = {
  [STATUS.TO_DO]: "info",
  [STATUS.IN_PROGRESS]: "info",
  [STATUS.UPCOMING]: "neutral",
  [STATUS.HANDED_IN]: "success",
  [STATUS.MISSED]: "warning",
} as const;

/** One round as the student sees it: what it is, its rules and window, then the paper itself. */
export function AssignmentDetail({ roundId, from }: { roundId: string; from?: string | undefined }) {
  const t = useTranslations("learnerRounds"),
    locale = useLocale() as Locale,
    { available, rounds } = useLearnerRounds(),
    runtime = useOptionalAssessmentRuntime(),
    shared = useOptionalInstructorPreview();
  const linkBack = useReturnLink();
  const round = rounds.find((item) => item.id === roundId);
  const delivery = runtime?.deliveries.find((item) => item.id === roundId);
  const back = <ReturnButton from={from} fallback={LEARNING_ROUTES.assignments} />;
  if (!available || !round || !delivery)
    return (
      <div className="flex min-w-0 flex-col gap-6">
        {back}
        <EmptyState title={t("detail.notFoundTitle")} description={t("detail.notFoundNote")} />
      </div>
    );
  const at = (iso: string) => formatDateTime(iso, locale);
  const used = delivery.history.length;
  // A video lesson that ends with this round: the student came from there and goes back there.
  const lessonQuiz = shared?.model.videoAssignments.find(
    (item) => item.quizSessionId === delivery.id && !item.cancelledAt,
  );
  const lesson = lessonQuiz && shared?.model.videoLessons.find((item) => item.id === lessonQuiz.lessonId);
  const facts = [
    {
      key: "opens",
      icon: CalendarClock,
      value: delivery.opensAt ? at(delivery.opensAt) : t("detail.anytime"),
    },
    {
      key: "closes",
      icon: Clock,
      value: delivery.closesAt ? at(delivery.closesAt) : t("detail.neverCloses"),
    },
    {
      key: "due",
      icon: Target,
      value: delivery.dueAt ? at(delivery.dueAt) : t("round.noDeadline"),
      note: delivery.dueAt ? t(`detail.late.${delivery.lateSubmission}`) : undefined,
    },
    {
      key: "duration",
      icon: Timer,
      value: delivery.durationMinutes
        ? t("detail.minutes", { count: delivery.durationMinutes })
        : t("detail.unlimited"),
    },
    {
      key: "attempts",
      icon: RotateCcw,
      value: delivery.maxAttempts
        ? t("detail.attemptsOf", { used, max: delivery.maxAttempts })
        : t("detail.attemptsOpen", { used }),
    },
    {
      key: "paper",
      icon: FileText,
      value: t("detail.paper", { count: delivery.questionCount, maximum: delivery.maximum }),
    },
  ] as const;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      {back}
      <header className="flex min-w-0 flex-col gap-4 rounded-card border border-border bg-surface p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={STATUS_BADGES[round.status]} label={t(`round.status.${round.status}`)} />
            <Badge variant="neutral" label={t(`detail.modes.${delivery.mode}`)} />
          </div>
          <TrailName name={round.name} />
          <h1 className="text-2xl font-semibold break-words">{round.name}</h1>
          <p className="text-sm text-fg-muted">
            {[delivery.title === round.name ? "" : delivery.title, round.className]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {delivery.teacherName ? (
            <p className="text-xs text-fg-muted">{t("detail.teacher", { name: delivery.teacherName })}</p>
          ) : null}
        </div>
        {round.attemptId ? (
          <span className="shrink-0">
            <Button
              variant="secondary"
              label={t("detail.viewResult")}
              href={linkBack(LEARNING_ROUTES.result(round.attemptId))}
            />
          </span>
        ) : null}
      </header>

      {lessonQuiz && lesson ? (
        <a
          // The lesson page carries the video player's security headers, which only a new document picks up.
          href={getPathname({ href: LEARNING_ROUTES.videoAssignment(lessonQuiz.id), locale })}
          className="flex min-w-0 items-center gap-3 rounded-card border border-border bg-info-subtle px-4 py-3 text-sm transition-colors duration-fast hover:bg-surface-hover"
        >
          <Icon icon={Clapperboard} size="md" color="secondary" />
          <span className="min-w-0 flex-1">{t("detail.lessonQuiz", { title: lesson.title })}</span>
        </a>
      ) : null}

      <dl className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {facts.map((fact) => (
          <div
            key={fact.key}
            className="flex min-w-0 items-start gap-3 rounded-card border border-border bg-surface p-4"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-canvas">
              <Icon icon={fact.icon} size="sm" color="secondary" />
            </span>
            <span className="min-w-0">
              <dt className="text-xs text-fg-muted">{t(`detail.facts.${fact.key}`)}</dt>
              <dd className="mt-0.5 text-sm font-semibold break-words">{fact.value}</dd>
              {"note" in fact && fact.note ? (
                <dd className="mt-0.5 text-xs text-fg-muted">{fact.note}</dd>
              ) : null}
            </span>
          </div>
        ))}
      </dl>

      {delivery.purpose ? (
        <section className="min-w-0 rounded-card border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold">{t("detail.purpose")}</h2>
          <p className="mt-2 text-sm whitespace-pre-wrap text-fg-muted">{delivery.purpose}</p>
        </section>
      ) : null}

      <Runtime roundId={round.id} takeHref={LEARNING_ROUTES.assignmentTake(round.id)} />
    </div>
  );
}
