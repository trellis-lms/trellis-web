"use client";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  canReadReviewAttempt,
  attemptScore,
} from "@/entities/instructor/assessmentReview/assessmentReview.preview";
import {
  deliverySnapshot,
  questionMaximum,
} from "@/entities/learning/assessment/assessmentDelivery.selectors";
import { countedAttempt } from "@/entities/learning/assessment/countedAttempt.selectors";
import { ATTEMPT_STATES } from "@/entities/learning/assessment/assessmentRuntime.constants";
import { CountedScoreBadge } from "@/features/learning/shared/assessment/CountedScoreBadge";
import { resolveStandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.preview";
import { canReadSubmission, gradeTotal } from "@/entities/instructor/grading/grading.preview";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { AttemptRecordSection } from "./AttemptRecordSection";
import { QuestionPayloadView } from "@/features/learning/shared/content/QuestionPayloadView";
import { TrailName } from "@/shared/navigation/TrailName";
export function AssessmentAttemptReview({ attemptId }: { attemptId?: string }) {
  const t = useTranslations("instructor.assessments"),
    tRoot = useTranslations("instructor"),
    locale = useLocale(),
    preview = useInstructorPreview();
  const own = preview.model.assessmentAttempts.filter((item) =>
    canReadReviewAttempt(preview.model, preview.persona, item),
  );
  /** Only worth marking where the student has more than one paper in the round. */
  const isCounted = (item: (typeof own)[number]) => {
    const papers = preview.model.assessmentAttempts.filter(
      (other) =>
        other.sessionId === item.sessionId &&
        other.learnerUserId === item.learnerUserId &&
        (other.state ?? ATTEMPT_STATES.SUBMITTED) === ATTEMPT_STATES.SUBMITTED,
    );
    const counted = countedAttempt(papers, (paper) => {
      const result = attemptScore(preview.model, paper);
      return result.pending ? null : result.score;
    });
    return papers.length > 1 && counted?.id === item.id;
  };
  const attempt = own.find((item) => item.id === attemptId);
  if (!attemptId)
    return (
      <div className="flex min-w-0 flex-col gap-5">
        <h1 className="text-2xl font-semibold">{t("reviewAttempts")}</h1>
        <p className="text-sm text-fg-muted">{t("reviewNote")}</p>
        <ul className="divide-y divide-border rounded-card border border-border bg-surface px-5">
          {own.map((item) => {
            const result = attemptScore(preview.model, item);
            return (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar name={item.learnerName} size="md" />
                  <div>
                    <h2 className="flex flex-wrap items-center gap-2 font-semibold">
                      {item.learnerName}
                      {isCounted(item) ? <CountedScoreBadge /> : null}
                    </h2>
                    <p className="mt-1 text-xs text-fg-muted">
                      {formatDateTime(item.submittedAt ?? "", locale)}
                    </p>
                    <p className="mt-2 text-sm text-fg-brand">
                      {t(result.pending ? "pendingTotal" : "completedTotal", {
                        score: result.score,
                        count: result.pending,
                      })}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  label={t("openAttempt")}
                  href={STUDIO_ROUTES.studioAttemptReview(item.id)}
                />
              </li>
            );
          })}
        </ul>
        {!own.length ? <EmptyState title={t("emptyAttempts")} description={t("reviewNote")} /> : null}
      </div>
    );
  if (!attempt)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const result = attemptScore(preview.model, attempt);
  const session = preview.model.assessmentSessions.find((item) => item.id === attempt.sessionId);
  const snapshot = session ? deliverySnapshot(preview.model, session) : null;
  const edition = session
    ? resolveStandaloneAssessment(preview.model, session.source)?.revision.number
    : null;
  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-5">
      <Button
        size="sm"
        variant="ghost"
        label={t("reviewAttempts")}
        href={STUDIO_ROUTES.studioAttemptReviews}
      />
      <header className="rounded-card border border-border bg-info-subtle p-5">
        <TrailName name={attempt.learnerName} />
        <h1 className="text-2xl font-semibold">{attempt.learnerName}</h1>
        <p className="mt-2 text-sm">{snapshot?.title}</p>
        <p className="mt-1 text-xs text-fg-muted">
          {t("pinnedVersion", { number: edition ?? 1 })} · {formatDateTime(attempt.submittedAt ?? "", locale)}
        </p>
        <p className="mt-4 text-lg font-semibold">
          {t(result.pending ? "pendingTotal" : "completedTotal", {
            score: result.score,
            count: result.pending,
          })}
        </p>
        {isCounted(attempt) ? (
          <p className="mt-2">
            <CountedScoreBadge />
          </p>
        ) : null}
        <p className="mt-2 text-xs text-fg-muted">{t("reviewNote")}</p>
      </header>
      <AttemptRecordSection attempt={attempt} />
      <ol className="space-y-4">
        {attempt.answers.map((answer, index) => {
          const entry = resolveQuestionRevision(preview.model, answer.revisionId);
          if (!entry) return null;
          const manual = preview.model.gradingSubmissions.find(
            (item) =>
              item.id === answer.manualSubmissionId &&
              canReadSubmission(preview.model, preview.persona, item, preview.userId),
          );
          const grade = manual?.grades.at(-1);
          const points = manual ? (grade ? gradeTotal(grade) : null) : answer.points;
          const max = questionMaximum(preview.model, snapshot, answer.revisionId);
          return (
            <li key={answer.revisionId} className="min-w-0 rounded-card border border-border bg-surface p-5">
              <p className="mb-3 text-xs font-semibold text-fg-brand">
                {t("questionNumber", { number: index + 1, points: max })}
              </p>
              <QuestionPayloadView
                payload={entry.revision.payload}
                points={max}
                showAnswers={instructorCan(preview.persona, C.ANSWER_READ)}
              />
              <h3 className="mt-5 text-sm font-semibold">{t("learnerAnswer")}</h3>
              <p className="mt-2 rounded-control bg-canvas p-3 text-sm whitespace-pre-wrap">
                {answer.text ||
                  answer.selectedOptionIds
                    .map(
                      (id) =>
                        entry.revision.payload.options.find((item) => item.id === id)?.text ??
                        t("unavailableAnswer"),
                    )
                    .join(" · ") ||
                  t("unanswered")}
              </p>
              <p className="mt-3 text-sm font-semibold">
                {points === null ? t("manualPending") : t("scoreValue", { score: points, max })}
              </p>
              {manual ? (
                <Button
                  className="mt-3"
                  size="sm"
                  variant="secondary"
                  label={t("manualReview")}
                  href={STUDIO_ROUTES.studioSubmission(manual.id)}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
