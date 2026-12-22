"use client";
import { MathText } from "@/features/learning/shared/math/MathText";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  ListChecks,
  LogOut,
  Paperclip,
  Send,
} from "@/ui/icons/lucide";
import {
  canReadSession,
  countedPaper,
  hasHandedIn,
  paperToOpen,
  participantPapers,
  participantReleasedAt,
  participantResult,
  participationStatus,
  sessionMaximum,
  sessionParticipantProfile,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import { canGradeSubmission, canReadSubmission } from "@/entities/instructor/grading/grading.preview";
import {
  deliverySnapshot,
  questionMaximum,
} from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { CountedScoreBadge } from "@/features/learning/shared/assessment/CountedScoreBadge";
import { Link } from "@/i18n/navigation";
import {
  isShuffled,
  optionsInOrder,
  questionsInOrder,
} from "@/entities/learning/assessment/attemptOrder.selectors";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { attemptIntegrity } from "@/entities/learning/assessment/attemptIntegrity.selectors";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import {
  PARTICIPATION as P,
  SESSION_PANELS,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import { scoreTone } from "@/features/learning/shared/scoreTone";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { ParticipantContact } from "../participants/ParticipantContact";
import { ParticipantViaBadge } from "../participants/ParticipantViaBadge";
import { AttemptFlags } from "./AttemptFlags";
import { ReleaseStateBadge } from "./ReleaseStateBadge";
import { AttemptRecordSection } from "../grading/AttemptRecordSection";
import { EssayScore } from "../grading/EssayScore";
import { TrailName } from "@/shared/navigation/TrailName";

const BYTES_PER_KB = 1024;
const MS_PER_MINUTE = 60_000;
const PERCENT = 100;
// The same bands as the score colour (`scoreTone`), in percent.
const GOOD_SHARE = 80;
const FAIR_SHARE = 50;
const STATUS_BADGES: Record<string, "info" | "success" | "warning"> = {
  [P.SUBMITTED]: "info",
  [P.PENDING]: "warning",
  [P.READY]: "info",
  [P.RELEASED]: "success",
  [P.CHANGED]: "warning",
};
/** How one answer stands, which colours its card and its square in the question strip. */
const MARKS = { RIGHT: "right", WRONG: "wrong", PENDING: "pending", GRADED: "graded" } as const;
type Mark = (typeof MARKS)[keyof typeof MARKS];
const MARK_SQUARE: Record<Mark, string> = {
  right: "bg-success-subtle text-success",
  wrong: "bg-danger-subtle text-danger",
  pending: "bg-warning-subtle text-warning",
  graded: "bg-info-subtle text-fg-brand",
};
const STATS = { RIGHT: "right", TIME: "time", SUBMITTED: "submitted", LEFT: "left" } as const;
/** An answer option: the student's pick, right or wrong, and the key the student missed. */
const OPTION_TONES = {
  CHOSEN_RIGHT: "border-success bg-success-subtle",
  CHOSEN_WRONG: "border-danger bg-danger-subtle",
  KEY: "border-success",
  OTHER: "border-border",
} as const;
const questionAnchor = (index: number) => `question-${index + 1}`;
// Options are lettered A, B, C… as the student saw them on the exam page.
const LETTER_A = 65;
const optionLetter = (index: number) => String.fromCharCode(LETTER_A + index);

/**
 * One student's paper in a round, opened from the round's results: who, how it went, then every
 * question with the answer marked. A written answer is scored in place; nothing else is required.
 */
export function StudentPaperPage({ sessionId, attemptId }: { sessionId: string; attemptId: string }) {
  const t = useTranslations("instructor.grading");
  const tSessions = useTranslations("instructor.sessions");
  const tRoot = useTranslations("instructor");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const session = preview.model.assessmentSessions.find(
    (item) => item.id === sessionId && canReadSession(preview.model, preview.persona, item, preview.userId),
  );
  const handedIn = session ? session.participants.filter((p) => hasHandedIn(preview.model, session, p)) : [];
  const index = handedIn.findIndex((p) => (p.attemptIds ?? [p.attemptId]).includes(attemptId));
  const seat = handedIn[index];
  // The page reads as of the attempt in its address, not the seat's latest one.
  const participant = seat ? { ...seat, attemptId } : undefined;
  const result = session && participant ? participantResult(preview.model, session, participant) : null;
  const learner =
    session && participant ? sessionParticipantProfile(preview.model, session, participant) : null;
  if (!session || !participant || !result || !learner)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;

  const { attempt } = result;
  const status = participationStatus(preview.model, session, participant);
  const maximum = sessionMaximum(preview.model, session);
  const flags = attemptIntegrity(attempt);
  const showKey = instructorCan(preview.persona, C.ANSWER_READ);
  const minutes =
    attempt.startedAt && attempt.submittedAt
      ? Math.max(
          1,
          Math.round((Date.parse(attempt.submittedAt) - Date.parse(attempt.startedAt)) / MS_PER_MINUTE),
        )
      : null;
  const papers = participantPapers(preview.model, session, participant);
  const countedId = countedPaper(preview.model, session, participant)?.attempt.id;
  const paperHref = (p: (typeof handedIn)[number] | undefined) => {
    const id = p ? paperToOpen(preview.model, session, p)?.attempt.id : undefined;
    return id ? STUDIO_ROUTES.studioSessionPaper(session.id, id) : undefined;
  };

  const snapshot = deliverySnapshot(preview.model, session);
  // The paper as this student saw it; `original` is the question's number in the printed paper.
  const paperIds = snapshot?.questionRevisionIds ?? [];
  const questions = questionsInOrder(attempt, attempt.answers).flatMap((answer) => {
    const entry = resolveQuestionRevision(preview.model, answer.revisionId);
    if (!entry) return [];
    const written = answer.manualSubmissionId
      ? preview.model.gradingSubmissions.find(
          (item) =>
            item.id === answer.manualSubmissionId &&
            canReadSubmission(preview.model, preview.persona, item, preview.userId),
        )
      : undefined;
    const payload = entry.revision.payload;
    const max = questionMaximum(preview.model, snapshot, answer.revisionId);
    const mark: Mark = written
      ? written.grades.length
        ? MARKS.GRADED
        : MARKS.PENDING
      : answer.points !== null && answer.points >= max
        ? MARKS.RIGHT
        : MARKS.WRONG;
    return [{ answer, payload, written, mark, max, original: paperIds.indexOf(answer.revisionId) + 1 }];
  });
  const autoScored = questions.filter((q) => !q.written);
  const right = autoScored.filter((q) => q.mark === MARKS.RIGHT).length;
  const share = maximum > 0 ? Math.round((result.score / maximum) * PERCENT) : 0;

  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-4">
      <TrailName name={learner.name} />
      <nav aria-label={t("paperNav")} className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <Button
          size="sm"
          variant="ghost"
          icon={<Icon icon={ChevronLeft} />}
          label={t("backToResults", { round: deliverySnapshot(preview.model, session)?.title ?? "" })}
          href={STUDIO_ROUTES.studioSession(session.id, SESSION_PANELS.RESULTS)}
        />
        {handedIn.length > 1 ? (
          <span className="flex items-center gap-2">
            <span className="text-sm text-fg-muted">
              {t("paperPosition", { current: index + 1, total: handedIn.length })}
            </span>
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon icon={ChevronLeft} />}
              label={t("previousPaper")}
              isIconOnly
              isDisabled={index === 0}
              href={paperHref(handedIn[index - 1])}
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<Icon icon={ChevronRight} />}
              label={t("nextPaper")}
              isIconOnly
              isDisabled={index === handedIn.length - 1}
              href={paperHref(handedIn[index + 1])}
            />
          </span>
        ) : null}
      </nav>

      <header className="min-w-0 rounded-card border border-border bg-surface">
        {/* The status labels are long: they take a row of their own under the name and the score. */}
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 p-4 sm:gap-x-4">
          <Avatar name={learner.name} size="md" />
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="text-lg font-semibold break-words">{learner.name}</span>
              <ParticipantViaBadge via={learner.via} />
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="flex items-baseline justify-end gap-1">
              <span
                className={`text-2xl font-semibold tabular-nums ${result.pending ? "text-fg" : scoreTone(result.score, maximum)}`}
              >
                {formatNumber(result.score, locale)}
              </span>
              <span className="text-sm text-fg-muted">/ {formatNumber(maximum, locale)}</span>
            </p>
            <div className="mt-1 w-24 sm:w-32">
              <ProgressBar
                label={t("scoreLabel")}
                isLabelHidden
                value={result.score}
                max={maximum || 1}
                variant={
                  result.pending
                    ? "neutral"
                    : share >= GOOD_SHARE
                      ? "success"
                      : share >= FAIR_SHARE
                        ? "warning"
                        : "error"
                }
              />
            </div>
            {result.pending ? (
              <p className="mt-1 text-xs font-medium text-warning">
                {t("pendingCount", { count: questions.filter((q) => q.mark === MARKS.PENDING).length })}
              </p>
            ) : null}
          </div>
          <span className="order-last flex min-w-0 basis-full flex-wrap items-center gap-2 text-xs text-fg-muted">
            <ParticipantContact participant={participant} attempt={attempt} />
            <Badge variant={STATUS_BADGES[status] ?? "info"} label={tSessions(`participation.${status}`)} />
            {isShuffled(attempt) ? <Badge variant="info" label={t("shuffledBadge")} /> : null}
            <ReleaseStateBadge releasedAt={participantReleasedAt(preview.model, session, participant)} />
            <AttemptFlags attempt={attempt} />
          </span>
        </div>
        <dl className="grid min-w-0 grid-cols-2 gap-x-4 gap-y-3 border-t border-border px-4 py-3 sm:grid-cols-4">
          {[
            {
              key: STATS.RIGHT,
              icon: ListChecks,
              label: t("statRight"),
              value: autoScored.length ? t("statRightValue", { right, total: autoScored.length }) : "—",
            },
            {
              key: STATS.TIME,
              icon: Clock,
              label: t("statTime"),
              value: minutes === null ? "—" : t("statMinutes", { count: minutes }),
            },
            {
              key: STATS.SUBMITTED,
              icon: Send,
              label: t("statSubmitted"),
              value: attempt.submittedAt ? formatDateTime(attempt.submittedAt, locale) : "—",
            },
            {
              key: STATS.LEFT,
              icon: LogOut,
              label: t("statLeft"),
              value: t("statLeftValue", { count: flags.leftCount }),
            },
          ].map((stat) => (
            <div key={stat.key} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2">
              <dt className="col-span-2 grid grid-cols-subgrid items-center text-xs text-fg-muted">
                <Icon icon={stat.icon} size="sm" color="secondary" />
                {stat.label}
              </dt>
              <dd
                className={`col-start-2 text-sm font-medium ${stat.key === STATS.LEFT && flags.leftCount ? "text-warning" : ""}`}
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      {papers.length > 1 ? (
        <nav
          aria-label={t("attemptsTitle")}
          className="min-w-0 overflow-hidden rounded-card border border-border bg-surface"
        >
          <h2 className="px-4 pt-3 text-sm font-semibold">{t("attemptsTitle")}</h2>
          <ul className="divide-y divide-border">
            {papers.map((paper, i) => (
              <li key={paper.attempt.id}>
                <Link
                  href={STUDIO_ROUTES.studioSessionPaper(session.id, paper.attempt.id)}
                  aria-current={paper.attempt.id === attempt.id ? "page" : undefined}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm transition-colors duration-fast hover:bg-surface-hover focus-visible:-outline-offset-2 aria-[current=page]:bg-info-subtle"
                >
                  <span className="min-w-0">
                    {t("attemptNumber", { number: i + 1 })}
                    {paper.attempt.submittedAt
                      ? ` · ${formatDateTime(paper.attempt.submittedAt, locale)}`
                      : ""}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    {paper.attempt.id === countedId ? <CountedScoreBadge /> : null}
                    {paper.pending ? (
                      <Badge variant="warning" label={t("marks.pending")} />
                    ) : (
                      <span className="font-semibold tabular-nums">
                        {formatNumber(paper.score, locale)} / {formatNumber(maximum, locale)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      <nav aria-label={t("questionStrip")} className="flex min-w-0 flex-wrap gap-2">
        {questions.map((q, i) => (
          <a
            key={q.answer.revisionId}
            href={`#${questionAnchor(i)}`}
            aria-label={t("questionJump", { number: i + 1, state: t(`marks.${q.mark}`) })}
            className={`flex size-9 items-center justify-center rounded-control text-sm font-semibold ${MARK_SQUARE[q.mark]}`}
          >
            {i + 1}
          </a>
        ))}
      </nav>

      <ol className="flex min-w-0 flex-col gap-4">
        {questions.map(({ answer, payload, written, mark, max, original }, i) => {
          const correctIds = payload.correctOptionIds ?? [payload.correctOptionId];
          return (
            <li
              key={answer.revisionId}
              id={questionAnchor(i)}
              className={`min-w-0 scroll-mt-4 rounded-card border border-border bg-surface p-5`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-fg-muted">
                  {t("questionLabel", { number: i + 1, max })}
                  {original && original !== i + 1 ? ` · ${t("originalNumber", { original })}` : ""}
                </p>
                {written ? (
                  <Badge variant={mark === MARKS.PENDING ? "warning" : "info"} label={t(`marks.${mark}`)} />
                ) : (
                  <span
                    className={`flex items-center gap-1 text-sm font-semibold ${mark === MARKS.RIGHT ? "text-success" : "text-danger"}`}
                  >
                    <Icon icon={mark === MARKS.RIGHT ? CircleCheck : CircleX} size="sm" />
                    {t("pointsOf", { score: answer.points ?? 0, max })}
                  </span>
                )}
              </div>
              <p className="mt-2 text-base leading-relaxed font-medium">
                <MathText text={payload.prompt} />
              </p>

              {written ? (
                <>
                  <p className="mt-4 rounded-control bg-canvas p-4 text-base leading-relaxed break-words whitespace-pre-wrap">
                    {written.response || t("noAnswer")}
                  </p>
                  {written.attachments.length ? (
                    <ul aria-label={t("attachments")} className="mt-3 flex flex-col gap-1">
                      {written.attachments.map((file) => (
                        <li key={file.name} className="flex min-w-0 items-center gap-2 text-sm">
                          <Icon icon={Paperclip} size="sm" />
                          <span className="min-w-0 truncate">{file.name}</span>
                          <span className="shrink-0 text-xs text-fg-muted">
                            {t("attachmentSize", {
                              size: formatNumber(Math.ceil(file.sizeBytes / BYTES_PER_KB), locale),
                            })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <EssayScore
                    key={written.id}
                    submission={written}
                    canGrade={canGradeSubmission(preview.model, preview.persona, written, preview.userId)}
                  />
                </>
              ) : payload.options.length ? (
                <ul className="mt-4 flex min-w-0 flex-col gap-2">
                  {optionsInOrder(attempt, answer.revisionId, payload.options).map((option, optionIndex) => {
                    const chosen = answer.selectedOptionIds.includes(option.id);
                    const isKey = showKey && correctIds.includes(option.id);
                    const tone = chosen
                      ? isKey || mark === MARKS.RIGHT
                        ? OPTION_TONES.CHOSEN_RIGHT
                        : OPTION_TONES.CHOSEN_WRONG
                      : isKey
                        ? OPTION_TONES.KEY
                        : OPTION_TONES.OTHER;
                    return (
                      <li
                        key={option.id}
                        className={`flex min-w-0 items-center justify-between gap-3 rounded-control border px-3 py-2 text-sm ${tone}`}
                      >
                        <span className="min-w-0 break-words">
                          <span className="sr-only">
                            {t("optionLetter", { letter: optionLetter(optionIndex) })}.{" "}
                          </span>
                          <span aria-hidden className="mr-2 font-semibold text-fg-muted">
                            {optionLetter(optionIndex)}.
                          </span>
                          {option.text}
                        </span>
                        <span className="shrink-0 text-xs font-medium text-fg-muted">
                          {[chosen ? t("chosen") : null, isKey ? t("correctOption") : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-4 rounded-control bg-canvas p-3 text-sm break-words">
                  {answer.text || t("noAnswer")}
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <details className="min-w-0 rounded-card border border-border bg-surface">
        <summary className="cursor-pointer p-4 text-sm font-semibold">{t("attemptTitle")}</summary>
        <div className="border-t border-border">
          <AttemptRecordSection attempt={attempt} isTitleHidden isFlat />
        </div>
      </details>
    </div>
  );
}
