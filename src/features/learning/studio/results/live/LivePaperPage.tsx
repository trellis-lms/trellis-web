"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useTeacherPaper } from "@/entities/examPapers/examPapers.queries";
import type { TeacherPaper } from "@/entities/examPapers/examPapers.types";
import { paperMarkOf } from "@/entities/examPapers/examPapers.utils";
import { PAPER_MARKS } from "@/entities/examPapers/examPapers.constants";
import { PAPER_BADGES, PAPER_STATUS } from "@/entities/examRounds/examRounds.constants";
import { CountedScoreBadge } from "@/features/learning/shared/assessment/CountedScoreBadge";
import { PaperScore } from "@/features/learning/shared/PaperScore";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { ApiError } from "@/shared/api/apiError";
import { HTTP_STATUS } from "@/shared/constants/http";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { TrailName } from "@/shared/navigation/TrailName";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ChevronLeft, ChevronRight, Clock, ListChecks, LogOut, Send } from "@/ui/icons/lucide";
import { ReleaseDialog } from "../../sessions/live/ReleaseDialog";
import { useRoundErrorText } from "../../sessions/live/useRoundErrorText";
import { useSeatName } from "../../sessions/live/useSeatName";
import { PaperQuestions } from "./PaperQuestions";
import { PaperRecord } from "./PaperRecord";

const MS_PER_MINUTE = 60_000;

/** One student's handed-in paper: how it went, every answer beside its key, and the scores to give. */
export function LivePaperPage({ attemptId }: { attemptId: string }) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText();
  const paper = useTeacherPaper(attemptId);
  if (paper.data) return <Paper key={paper.data.attemptId} paper={paper.data} />;
  if (paper.isPending)
    return (
      <div
        role="status"
        aria-label={t("common.loading")}
        className="mx-auto flex w-full max-w-4xl flex-col gap-4"
      >
        <Skeleton height={160} />
        <Skeleton height={320} />
      </div>
    );
  return ApiError.is(paper.error) && paper.error.status === HTTP_STATUS.NOT_FOUND ? (
    <EmptyState
      title={t("paper.notFoundTitle")}
      description={t("paper.notFoundNote")}
      actions={<Button variant="secondary" label={t("common.back")} href={STUDIO_ROUTES.studioSessions} />}
    />
  ) : (
    <ErrorState
      title={t("common.loadFailed")}
      description={errorText(paper.error)}
      retryLabel={t("common.retry")}
      onRetry={() => void paper.refetch()}
    />
  );
}

function Paper({ paper }: { paper: TeacherPaper }) {
  const t = useTranslations("instructor.grading"),
    tRounds = useTranslations("examRounds");
  const name = useSeatName()(paper);
  const [isReleasing, setIsReleasing] = useState(false);
  // A new comment alone keeps the "released" status, yet the student sees it only after a release.
  const [hasSaved, setHasSaved] = useState(false);
  // A release names the student's newest paper and takes their earlier marked ones along.
  const newest = paper.papers.at(-1);
  const isAgain = paper.paperStatus === PAPER_STATUS.CHANGED || paper.paperStatus === PAPER_STATUS.RELEASED;
  const canRelease =
    !paper.voidedAt &&
    newest?.paperStatus !== PAPER_STATUS.TO_MARK &&
    (paper.paperStatus === PAPER_STATUS.READY ||
      paper.paperStatus === PAPER_STATUS.CHANGED ||
      (hasSaved && paper.paperStatus === PAPER_STATUS.RELEASED));
  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-4">
      <TrailName name={name} />
      <nav aria-label={t("paperNav")} className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <Button
          size="sm"
          variant="ghost"
          icon={<Icon icon={ChevronLeft} />}
          label={paper.roundName}
          href={STUDIO_ROUTES.studioSession(paper.roundId)}
        />
        <span className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            icon={<Icon icon={ChevronLeft} />}
            label={t("previousPaper")}
            isIconOnly
            isDisabled={!paper.previousAttemptId}
            href={paper.previousAttemptId ? STUDIO_ROUTES.studioPaper(paper.previousAttemptId) : undefined}
          />
          <Button
            size="sm"
            variant="secondary"
            icon={<Icon icon={ChevronRight} />}
            label={t("nextPaper")}
            isIconOnly
            isDisabled={!paper.nextAttemptId}
            href={paper.nextAttemptId ? STUDIO_ROUTES.studioPaper(paper.nextAttemptId) : undefined}
          />
        </span>
      </nav>
      <PaperHeader
        paper={paper}
        action={
          canRelease ? (
            <Button
              variant="primary"
              size="sm"
              label={tRounds(isAgain ? "results.releaseAgain" : "results.release")}
              onClick={() => setIsReleasing(true)}
            />
          ) : null
        }
      />
      {paper.voidedAt ? (
        <p className="rounded-control bg-danger-subtle p-3 text-sm">{tRounds("paper.voidedNote")}</p>
      ) : null}
      <OtherPapers paper={paper} />
      <PaperQuestions paper={paper} onSaved={() => setHasSaved(true)} />
      <PaperRecord paper={paper} />
      {isReleasing && newest?.gradeNumber ? (
        <ReleaseDialog
          roundId={paper.roundId}
          papers={[
            {
              studentId: paper.studentId,
              guestId: paper.guestId,
              name,
              attemptId: newest.attemptId,
              gradeNumber: newest.gradeNumber,
            },
          ]}
          onClose={() => setIsReleasing(false)}
          onReleased={() => setHasSaved(false)}
        />
      ) : null}
    </div>
  );
}

function PaperHeader({ paper, action }: { paper: TeacherPaper; action: React.ReactNode }) {
  const t = useTranslations("instructor.grading"),
    tRounds = useTranslations("examRounds"),
    locale = useLocale() as Locale;
  const name = useSeatName()(paper);
  const automatic = paper.sections.flatMap((section) => section.questions).filter((entry) => !entry.manual);
  const right = automatic.filter((entry) => paperMarkOf(entry) === PAPER_MARKS.RIGHT).length;
  const minutes = Math.max(
    1,
    Math.round((Date.parse(paper.handedInAt) - Date.parse(paper.startedAt)) / MS_PER_MINUTE),
  );
  const stats = [
    {
      key: "right",
      icon: ListChecks,
      label: t("statRight"),
      value: automatic.length ? t("statRightValue", { right, total: automatic.length }) : "—",
    },
    { key: "time", icon: Clock, label: t("statTime"), value: t("statMinutes", { count: minutes }) },
    {
      key: "handedIn",
      icon: Send,
      label: t("statSubmitted"),
      value: formatDateTime(paper.handedInAt, locale),
    },
    {
      key: "left",
      icon: LogOut,
      label: t("statLeft"),
      value: t("statLeftValue", { count: paper.leaveCount ?? 0 }),
      isWarning: Boolean(paper.leaveCount),
    },
  ];
  return (
    <header className="min-w-0 rounded-card border border-border bg-surface">
      <div className="flex min-w-0 items-start gap-3 p-4 sm:gap-4">
        <Avatar name={name} size="md" />
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="text-lg font-semibold break-words">{name}</h1>
          {paper.email ? <p className="text-sm break-words text-fg-muted">{paper.email}</p> : null}
          <p className="flex flex-wrap gap-1.5">
            {paper.voidedAt ? (
              <Badge variant="error" label={tRounds("participants.voided")} />
            ) : paper.paperStatus ? (
              <Badge
                variant={PAPER_BADGES[paper.paperStatus]}
                label={tRounds(`participants.paper.${paper.paperStatus}`)}
              />
            ) : null}
            {paper.guestId ? <Badge variant="info" label={tRounds("participants.guest")} /> : null}
            {paper.late ? <Badge variant="warning" label={tRounds("student.lateBadge")} /> : null}
            {paper.restricted && !paper.voidedAt ? (
              <Badge variant="error" label={tRounds("participants.status.RESTRICTED")} />
            ) : null}
          </p>
        </div>
        {paper.score !== undefined && paper.maxScore !== undefined ? (
          <div className="shrink-0 text-right">
            <PaperScore score={paper.score} maximum={paper.maxScore} className="text-xl" hasPoints />
            {paper.pendingCount ? (
              <p className="mt-1 hidden text-xs font-medium text-warning sm:block">
                {t("pendingCount", { count: paper.pendingCount })}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
      {action || (paper.releasedAt && !paper.voidedAt) ? (
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 pb-4">
          <p className="min-w-0 text-sm text-fg-muted">
            {paper.releasedAt
              ? tRounds("paper.releasedAt", { date: formatDateTime(paper.releasedAt, locale) })
              : tRounds("paper.notReleased")}
            {paper.paperStatus === PAPER_STATUS.CHANGED &&
            paper.releasedScore !== undefined &&
            paper.maxScore !== undefined ? (
              <span className="block">
                {tRounds("paper.studentSees")}{" "}
                <PaperScore score={paper.releasedScore} maximum={paper.maxScore} />
              </span>
            ) : null}
          </p>
          {action}
        </div>
      ) : null}
      <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-3 border-t border-border px-4 py-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.key}
            className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start items-center gap-x-2"
          >
            <dt className="col-span-2 grid grid-cols-subgrid items-center text-xs text-fg-muted">
              <Icon icon={stat.icon} size="sm" color="secondary" />
              {stat.label}
            </dt>
            <dd className={`col-start-2 text-sm font-medium ${stat.isWarning ? "text-warning" : ""}`}>
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

/** Every attempt of the student in this round, when there is more than one. */
function OtherPapers({ paper }: { paper: TeacherPaper }) {
  const t = useTranslations("instructor.grading"),
    locale = useLocale() as Locale;
  if (paper.papers.length < 2) return null;
  return (
    <nav
      aria-label={t("attemptsTitle")}
      className="min-w-0 overflow-hidden rounded-card border border-border bg-surface"
    >
      <h2 className="px-4 pt-3 text-sm font-semibold">{t("attemptsTitle")}</h2>
      <ul className="divide-y divide-border">
        {paper.papers.map((entry, index) => (
          <li key={entry.attemptId}>
            <Link
              href={STUDIO_ROUTES.studioPaper(entry.attemptId)}
              aria-current={entry.attemptId === paper.attemptId ? "page" : undefined}
              className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm transition-colors duration-fast hover:bg-surface-hover focus-visible:-outline-offset-2 aria-[current=page]:bg-info-subtle"
            >
              <span className="min-w-0">
                {t("attemptNumber", { number: entry.number ?? index + 1 })} ·{" "}
                {formatDateTime(entry.handedInAt, locale)}
              </span>
              <span className="flex flex-wrap items-center gap-2">
                {entry.counted ? <CountedScoreBadge /> : null}
                {entry.paperStatus === PAPER_STATUS.TO_MARK ? (
                  <Badge variant="warning" label={t("marks.pending")} />
                ) : entry.score !== undefined && entry.maxScore !== undefined ? (
                  <PaperScore score={entry.score} maximum={entry.maxScore} />
                ) : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
