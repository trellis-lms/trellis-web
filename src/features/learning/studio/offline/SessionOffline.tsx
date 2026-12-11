"use client";
import { OFFLINE_MAPPING as M } from "@/entities/instructor/sessions/assessmentSession.constants";
import { canReadSubmission } from "@/entities/instructor/grading/grading.preview";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import {
  SESSION_OFFLINE_PACKAGES as P,
  SESSION_ACTIONS as A,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import { OFFLINE_SAMPLE, offlineMappingStatus } from "@/entities/instructor/sessions/sessionOffline.preview";
import {
  canManageSession,
  releasedParticipantView,
  sessionMaximum,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import type {
  AssessmentSession,
  SessionCommand,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { SessionCommandDialog } from "../sessions/SessionCommandDialog";
export function SessionOffline({ session }: { session: AssessmentSession }) {
  const t = useTranslations("instructor.sessions"),
    preview = useInstructorPreview();
  const [packageId, setPackageId] = useState<string>(P.COMPLETE),
    [learnerId, setLearnerId] = useState(""),
    [pageId, setPageId] = useState<string>(OFFLINE_SAMPLE.pageId),
    [command, setCommand] = useState<SessionCommand | null>(null),
    [report, setReport] = useState(false);
  const status = offlineMappingStatus(preview.model, session, preview.persona, packageId, learnerId, pageId),
    receipt = session.receipts.find((r) => r.packageId === packageId);
  const learners = session.participants.flatMap((p) =>
    preview.model.managedLearners.filter((l) => l.id === p.learnerId),
  );
  const template = preview.model.gradingSubmissions.find(
    (s) =>
      s.id === OFFLINE_SAMPLE.submissionId &&
      s.courseSlug === session.courseSlug &&
      s.courseVersionId === session.versionId &&
      s.assessmentId === session.assessmentId &&
      canManageSession(preview.persona) &&
      canReadSubmission(preview.model, preview.persona, s, preview.userId),
  );
  const reportRows = session.participants.flatMap((p) => {
    const view = releasedParticipantView(preview.model, preview.persona, session, p),
      learner = learners.find((l) => l.id === p.learnerId);
    return view?.score !== undefined && learner ? [{ name: learner.name, score: view.score }] : [];
  });
  return (
    <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-4">
      <p className="text-sm text-fg-muted">{t("offlineNote")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Selector
          label={t("package")}
          value={packageId}
          onChange={setPackageId}
          options={[
            { value: P.COMPLETE, label: t("completePackage") },
            { value: P.MISSING, label: t("missingPackage") },
            { value: P.UNSUPPORTED, label: t("unsupportedPackage") },
            { value: P.AMBIGUOUS, label: t("ambiguousPackage") },
            { value: P.LOW_CONFIDENCE, label: t("lowConfidencePackage") },
          ]}
        />
        <Selector
          label={t("page")}
          value={pageId}
          onChange={setPageId}
          options={[{ value: OFFLINE_SAMPLE.pageId, label: t("page") }]}
        />
        <Selector
          label={t("mapLearner")}
          value={learnerId}
          onChange={setLearnerId}
          options={learners.map((l) => ({ value: l.id, label: l.name }))}
        />
      </div>
      {template && packageId === P.COMPLETE ? (
        <section className="space-y-2 rounded-control bg-canvas p-3">
          <h2 className="text-sm font-semibold">{t("sampleResponse")}</h2>
          <p className="text-xs text-fg-muted">
            {template.studentName} · {t("source")}
          </p>
          <p className="text-sm whitespace-pre-wrap">{template.response}</p>
        </section>
      ) : null}
      <p role="status" className="text-sm text-fg-brand">
        {t(status)}
      </p>
      <p className="text-xs text-fg-muted">{t("receiptNote")}</p>
      {receipt ? <p className="text-sm break-all">{t("receiptValue", { id: receipt.attemptId })}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          label={t("stage")}
          isDisabled={!canManageSession(preview.persona) || (status !== M.READY && status !== M.RECEIPT)}
          onClick={() =>
            setCommand({
              kind: A.OFFLINE,
              sessionId: session.id,
              expectedRevision: session.revision,
              reason: "",
              confirmed: false,
              packageId,
              learnerId,
              pageId,
            })
          }
        />
        <Button
          variant="secondary"
          label={t("report")}
          isDisabled={!canManageSession(preview.persona)}
          onClick={() => setReport(true)}
        />
      </div>
      {command ? (
        <SessionCommandDialog
          command={command}
          affected={learners.filter((l) => l.id === learnerId).map((l) => l.name)}
          onClose={() => setCommand(null)}
        />
      ) : null}
      <Dialog isOpen={report} onOpenChange={setReport}>
        <DialogHeader title={t("report")} onOpenChange={setReport} />
        <section className="space-y-4 p-5">
          <p className="text-sm text-fg-muted">{t("reportNote")}</p>
          {reportRows.length ? (
            <ul className="divide-y divide-border">
              {reportRows.map((r, i) => (
                <li key={i} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                  <p>{r.name}</p>
                  <p>
                    {t("scoreValue", { score: r.score, maximum: sessionMaximum(preview.model, session) })}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">{t("withheld")}</p>
          )}
        </section>
      </Dialog>
    </section>
  );
}
