"use client";
import { QuestionPayloadView } from "../content/QuestionPayloadView";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { HStack } from "@astryxdesign/core/Stack";
import { useWorkbooks } from "./WorkbookContext";
import { WorkbookEditor } from "./WorkbookEditor";
import { WorkbookBlocks } from "./WorkbookBlocks";
import { AssessmentRuntimeContext } from "../assessment/AssessmentRuntimeContext";
import { LearnerAssessmentRuntime } from "../assessment/LearnerAssessmentRuntime";
import { useInstructorPreview } from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";
import { WORKBOOK_ACTIONS as A } from "@/entities/learning/workbooks/workbook.constants";
import { WORKBOOK_ROUTES } from "@/shared/constants/routes/workbook.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { LEARNER_PREVIEW_ROUTES } from "@/shared/constants/routes/learnerPreview.routes";
import {
  defaultSessionSettings,
  sessionModePreset,
} from "@/entities/instructor/sessions/assessmentSession.defaults";
import { SESSION_MODES } from "@/entities/instructor/sessions/assessmentSession.constants";
export function WorkbookLibrary({ area }: { area: ContentArea }) {
  const api = useWorkbooks(),
    t = useTranslations("workbooks"),
    preview = useInstructorPreview();
  const [editing, setEditing] = useState<string | null | undefined>(undefined),
    [viewing, setViewing] = useState<{ id: string; revision: string } | null>(null),
    [sessionId, setSessionId] = useState<string | null>(null),
    [classId, setClassId] = useState(""),
    [error, setError] = useState<string | null>(null),
    [status, setStatus] = useState<string | null>(null),
    [busy, setBusy] = useState(false);
  const workbooks = api.owned(area).filter((w) => !w.archived),
    actor = preview.contentActor(area),
    classes = preview.model.teachingCohorts.filter(
      (c) => c.instructorId === actor.userId && c.personal && !c.personal.archived,
    );
  const workbook = editing ? workbooks.find((w) => w.id === editing) : undefined,
    view = viewing ? api.view(viewing.id, viewing.revision, area) : undefined;
  if (editing !== undefined)
    return (
      <WorkbookEditor
        key={editing ?? "new"}
        workbook={workbook}
        area={area}
        onClose={() => setEditing(undefined)}
      />
    );
  return (
    <section className="min-w-0 space-y-5">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-fg-muted">{t("description")}</p>
        <HStack className="flex flex-wrap gap-2">
          <Button label={t("create")} onClick={() => setEditing(null)} />
          <Button
            label={t("openBank")}
            variant="secondary"
            href={
              area === CONTENT_AREAS.LEARNING
                ? LEARNER_PREVIEW_ROUTES.library
                : STUDIO_ROUTES.studioQuestionBank
            }
          />
          <Button
            label={t(area === CONTENT_AREAS.LEARNING ? "openRevisions" : "openGrading")}
            variant="secondary"
            href={area === CONTENT_AREAS.LEARNING ? WORKBOOK_ROUTES.revisions : STUDIO_ROUTES.studioGrading}
          />
        </HStack>
      </header>
      {classes.length ? (
        <Selector
          label={t("class")}
          value={classId}
          options={[
            { value: "", label: t("select") },
            ...classes.map((c) => ({ value: c.id, label: c.name })),
          ]}
          onChange={setClassId}
        />
      ) : null}
      {!workbooks.length ? (
        <EmptyState title={t("empty")} />
      ) : (
        <ul className="divide-y divide-border rounded-control border border-border px-4">
          {workbooks
            .filter((w) => !w.archived)
            .map((w) => (
              <li key={w.id} className="space-y-3 py-4">
                <h2 className="text-lg font-semibold">{w.draft.title}</h2>
                <p className="text-sm text-fg-muted">{w.draft.subject}</p>
                <HStack className="flex flex-wrap gap-2">
                  <Button label={t("edit")} variant="secondary" onClick={() => setEditing(w.id)} />
                  <Button
                    label={t("archive")}
                    variant="ghost"
                    isDisabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      const result = await api.run(
                        { kind: A.ARCHIVE, workbookId: w.id, expectedRevision: w.revision },
                        api.generation(area),
                        area,
                      );
                      setBusy(false);
                      if (!result.ok) setError(t(`errors.${result.error}`));
                    }}
                  />
                </HStack>
                <ol className="space-y-3">
                  {w.versions.map((v) => (
                    <li key={v.id} className="space-y-2 border-t border-border pt-3">
                      <p>{t("version", { number: v.number })}</p>
                      <HStack className="flex flex-wrap gap-2">
                        <Button
                          label={t("preview")}
                          variant="secondary"
                          onClick={() => setViewing({ id: w.id, revision: v.id })}
                        />
                        <Button
                          label={t("practice")}
                          variant="secondary"
                          isDisabled={busy}
                          onClick={async () => {
                            setBusy(true);
                            const result = await api.run(
                              { kind: A.PRACTICE, workbookId: w.id, revisionId: v.id },
                              api.generation(area),
                              area,
                            );
                            setBusy(false);
                            if (result.ok) setSessionId(result.sessionId ?? null);
                            else setError(t(`errors.${result.error}`));
                          }}
                        />
                        <Button
                          label={t("assign")}
                          isDisabled={busy || !classId}
                          onClick={async () => {
                            setBusy(true);
                            const result = await api.run(
                              {
                                kind: A.ASSIGN,
                                workbookId: w.id,
                                revisionId: v.id,
                                classId,
                                settings: {
                                  ...defaultSessionSettings(v.title),
                                  ...sessionModePreset(SESSION_MODES.HOMEWORK),
                                },
                              },
                              api.generation(area),
                              area,
                            );
                            setBusy(false);
                            if (result.ok) setStatus(t("assigned"));
                            else setError(t(`errors.${result.error}`));
                          }}
                        />
                      </HStack>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
        </ul>
      )}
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
      {view ? (
        <section className="space-y-3">
          <Button label={t("close")} onClick={() => setViewing(null)} />
          <h2 className="text-xl font-semibold">{view.title}</h2>
          <WorkbookBlocks
            view={view}
            question={(id) => {
              const entry = resolveQuestionRevision(preview.model, id);
              return entry ? (
                <QuestionPayloadView payload={entry.revision.payload} showAnswers={false} />
              ) : null;
            }}
          />
        </section>
      ) : null}
      {sessionId ? (
        <AssessmentRuntimeContext.Provider value={api.runtime(area)}>
          <LearnerAssessmentRuntime sessionId={sessionId} />
        </AssessmentRuntimeContext.Provider>
      ) : null}
    </section>
  );
}
