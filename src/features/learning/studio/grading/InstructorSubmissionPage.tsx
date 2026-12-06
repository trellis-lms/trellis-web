"use client";
import { SubmissionRevisionPanel } from "./SubmissionRevisionPanel";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  canReadSubmission,
  gradingContext,
  activeSubmissionDelegation,
  canReadGradingKey,
  canGradeSubmission,
  gradeTotal,
} from "@/entities/instructor/grading/grading.preview";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { GradingHistory } from "./GradingHistory";
const GradingEditor = dynamic(() =>
  import("./SubmissionGradingEditor").then((module) => module.SubmissionGradingEditor),
);
export function InstructorSubmissionPage({ submissionId }: { submissionId: string }) {
  const t = useTranslations("instructor.grading");
  const tRoot = useTranslations("instructor");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const submission = preview.model.gradingSubmissions.find(
    (item) =>
      item.id === submissionId && canReadSubmission(preview.model, preview.persona, item, preview.userId),
  );
  const context = submission ? gradingContext(preview.model, submission) : null;
  if (!submission || !context)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const delegated = activeSubmissionDelegation(preview.model, preview.persona, submission);
  const showKey = canReadGradingKey(preview.model, preview.persona, submission, preview.userId);
  const writable = canGradeSubmission(preview.model, preview.persona, submission, preview.userId);
  const current = submission.grades.at(-1);
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioGrading} />
        <div className="mt-4 flex items-center gap-3">
          <Avatar name={submission.studentName} size="lg" />
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold">{t("detailTitle", { name: submission.studentName })}</h1>
            <p className="mt-1 text-sm text-fg-muted">{context.assessment.title}</p>
          </div>
        </div>
        <p className="mt-3 text-sm text-fg-muted">
          {context.title} · {context.cohort.name}
        </p>
      </header>
      {delegated ? (
        <section className="rounded-card border border-border bg-info-subtle p-4">
          <h2 className="text-sm font-semibold">{t("delegatedScope")}</h2>
          <p className="mt-2 text-sm">
            {t("delegationNote", {
              course: context.title,
              date: formatDateTime(delegated.until, locale),
            })}
          </p>
          <p className="mt-2 text-xs text-fg-muted">
            {t(writable ? "delegationCanGrade" : "delegationReadOnly")}
          </p>
        </section>
      ) : null}
      <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="min-w-0 rounded-card border border-border bg-surface p-5">
          <h2 className="text-lg font-semibold">{t("responseTitle")}</h2>
          <p className="mt-3 text-sm font-medium">{context.revision.payload.prompt}</p>
          <blockquote className="mt-4 rounded-control border border-border bg-canvas p-4 text-base leading-relaxed whitespace-pre-wrap">
            {submission.response}
          </blockquote>
          <p className="mt-3 text-xs text-fg-muted">
            {t("submitted", { date: formatDateTime(submission.submittedAt, locale) })}
          </p>
          {submission.attachments.length ? (
            <div className="mt-5 border-t border-border pt-4">
              <h3 className="text-sm font-semibold">{t("attachments")}</h3>
              <ul className="mt-3 space-y-2">
                {submission.attachments.map((file) => (
                  <li key={file.name} className="rounded-control border border-border p-3">
                    <p className="text-sm break-words">{file.name}</p>
                    <p className="mt-1 text-xs text-fg-muted">
                      {t("attachmentMeta", {
                        type: file.mimeType,
                        size: formatNumber(file.sizeBytes, locale),
                      })}
                    </p>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-fg-muted">{t("attachmentNote")}</p>
            </div>
          ) : null}
        </section>
        <aside className="min-w-0 rounded-card border border-border bg-surface p-5">
          <Badge variant={current ? "success" : "warning"} label={t(current ? "graded" : "waiting")} />
          <p className="mt-3 text-2xl font-semibold">
            {current ? t("score", { score: gradeTotal(current), max: context.maximum }) : t("ungraded")}
          </p>
          <dl className="mt-5 space-y-3 text-sm">
            <div>
              <dt className="text-fg-muted">{t("courseEdition")}</dt>
              <dd className="mt-1 font-medium">{t("edition", { number: context.edition })}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">{t("questionEdition")}</dt>
              <dd className="mt-1 font-medium">{t("edition", { number: context.revision.number })}</dd>
            </div>
            <div>
              <dt className="text-fg-muted">{t("rubricEdition")}</dt>
              <dd className="mt-1 font-medium">{t("edition", { number: context.rubric.number })}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs leading-relaxed text-fg-muted">{t("pinnedNote")}</p>
        </aside>
      </div>
      {showKey ? (
        <details className="rounded-card border border-border bg-surface p-5">
          <summary className="cursor-pointer text-base font-semibold">{t("reviewGuide")}</summary>
          <p className="mt-3 text-sm text-fg-muted">{t("rubricProposal")}</p>
          <ul className="mt-4 space-y-3">
            {context.rubric.criteria.map((item) => (
              <li key={item.id}>
                <h3 className="text-sm font-semibold">{item.label}</h3>
                <p className="mt-1 text-sm text-fg-muted">{item.description}</p>
              </li>
            ))}
          </ul>
        </details>
      ) : (
        <p className="rounded-control bg-info-subtle p-3 text-sm text-fg-brand">{t("keyRestricted")}</p>
      )}
      {writable ? (
        <GradingEditor key={submission.id} submission={submission} />
      ) : (
        <p className="text-sm text-fg-muted">{t("readOnly")}</p>
      )}
      {writable ? <SubmissionRevisionPanel submission={submission} /> : null}
      <GradingHistory submission={submission} showNotes={showKey} />
      {writable ? (
        <details className="rounded-card border border-border bg-canvas p-4">
          <summary className="cursor-pointer text-sm font-medium">{t("concurrentScenario")}</summary>
          <p className="mt-2 text-xs text-fg-muted">{t("concurrentNote")}</p>
          <Button
            className="mt-3"
            size="sm"
            variant="secondary"
            label={t("simulateConcurrent")}
            onClick={() => preview.simulateConcurrentGrade(submission.id)}
          />
        </details>
      ) : null}
    </div>
  );
}
