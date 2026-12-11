"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { DateTimeInput, type ISODateTimeString } from "@astryxdesign/core/DateTimeInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/Stack";
import type { GradingSubmission } from "@/entities/instructor/grading/grading.types";
import { useWorkbooks } from "@/features/learning/shared/workbooks/WorkbookContext";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import {
  releasedGrade,
  revisionRoot,
  plainTextComparison,
} from "@/entities/learning/revisions/revision.selectors";
import { REVISION_ACTIONS as A, TASK_STATES as T } from "@/entities/learning/revisions/revision.types";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
export function SubmissionRevisionPanel({ submission }: { submission: GradingSubmission }) {
  const api = useWorkbooks(),
    preview = useInstructorPreview(),
    t = useTranslations("workbooks"),
    area = CONTENT_AREAS.TEACHING;
  const [deadline, setDeadline] = useState(""),
    [reason, setReason] = useState(""),
    [error, setError] = useState<string | null>(null),
    [status, setStatus] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  const released = releasedGrade(preview.model, submission.id),
    root = revisionRoot(preview.model, submission),
    parent = preview.model.gradingSubmissions.find((s) => s.id === submission.revisionInfo?.parentId),
    comparison = parent ? plainTextComparison(parent.response, submission.response) : null;
  const events = root?.taskEvents?.filter((e) => e.submissionId === submission.id) ?? [];
  const requestTasks =
    parent?.revisionRequests?.find((r) => r.id === submission.revisionInfo?.requestId)?.tasks ?? [];
  return (
    <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5">
      <h2 className="text-lg font-semibold">{t("feedbackTitle")}</h2>
      <p className="text-xs text-fg-muted">{t("effectivePolicy")}</p>
      <p className="text-sm text-fg-muted">{t("requestNote")}</p>
      {comparison ? (
        <details>
          <summary className="cursor-pointer font-medium">{t("compare")}</summary>
          <p className="mt-3 whitespace-pre-wrap">
            {comparison.prefix}
            <del className="bg-danger-subtle">{comparison.removed}</del>
            <ins className="bg-success-subtle">{comparison.added}</ins>
            {comparison.suffix}
          </p>
          <p className="mt-3 whitespace-pre-wrap">{submission.revisionInfo?.changeNote}</p>
        </details>
      ) : null}
      {root ? (
        <HStack className="flex flex-wrap gap-2">
          {preview.model.gradingSubmissions
            .filter(
              (s) =>
                s.id === root.id ||
                (s.revisionInfo?.rootId === root.id && s.revisionInfo.state === "submitted"),
            )
            .map((s) => (
              <Button
                key={s.id}
                variant="ghost"
                label={t("version", { number: s.revisionInfo?.number ?? 1 })}
                href={STUDIO_ROUTES.studioSubmission(s.id)}
              />
            ))}
        </HStack>
      ) : null}
      {released && released.session.settings.mode === "homework" && !submission.revisionRequests?.length ? (
        <>
          <DateTimeInput
            label={t("deadline")}
            value={deadline ? (deadline as ISODateTimeString) : undefined}
            onChange={(v) => setDeadline(v ?? "")}
          />
          <TextArea label={t("reason")} value={reason} onChange={setReason} />
          <Button
            label={t("request")}
            isDisabled={busy || !deadline || !reason.trim()}
            onClick={async () => {
              setBusy(true);
              setError(null);
              const date = new Date(deadline);
              const result = await api.revise(
                {
                  kind: A.REQUEST,
                  submissionId: submission.id,
                  expectedRevision: submission.revision,
                  gradeId: released.grade.id,
                  deadline: Number.isFinite(date.getTime()) ? date.toISOString() : "",
                  reason,
                },
                api.generation(area),
                area,
              );
              setBusy(false);
              if (!result.ok) setError(t(`errors.${result.error}`));
              else setStatus(t("requested"));
            }}
          />
        </>
      ) : null}
      {submission.revisionRequests?.map((r) => (
        <p key={r.id} className="text-sm">
          {t("deadlineValue", { date: r.deadline })} · {r.reason}
        </p>
      ))}
      {requestTasks.length ? (
        <>
          <TextArea label={t("reason")} value={reason} onChange={setReason} />
          <ul className="space-y-3">
            {requestTasks.map((task) => {
              const taskId = task.id;
              const event = events.findLast((e) => e.taskId === taskId);
              return (
                <li key={taskId} className="space-y-2">
                  <p>
                    {task?.text} ·{" "}
                    {t(
                      event?.state === T.CONFIRMED
                        ? "confirmed"
                        : event?.state === T.REOPENED
                          ? "reopened"
                          : event
                            ? "addressed"
                            : "unaddressed",
                    )}
                  </p>
                  <HStack className="flex flex-wrap gap-2">
                    {[T.CONFIRMED, T.REOPENED].map((state) => (
                      <Button
                        key={state}
                        variant="secondary"
                        label={t(state === T.CONFIRMED ? "confirmTask" : "reopenTask")}
                        isDisabled={busy || !reason.trim() || !event}
                        onClick={async () => {
                          setBusy(true);
                          const result = await api.revise(
                            {
                              kind: A.TASK,
                              submissionId: submission.id,
                              expectedRevision: submission.revision,
                              taskId,
                              state,
                              note: reason,
                            },
                            api.generation(area),
                            area,
                          );
                          setBusy(false);
                          if (!result.ok) setError(t(`errors.${result.error}`));
                          else setStatus(t("actionSaved"));
                        }}
                      />
                    ))}
                  </HStack>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
      {error ? (
        <p role="alert" className="text-danger">
          {error}
        </p>
      ) : null}
      {status ? (
        <p role="status" className="text-success">
          {status}
        </p>
      ) : null}
    </section>
  );
}
