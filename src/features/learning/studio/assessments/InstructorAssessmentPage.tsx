"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { QUESTION_ACTIONS } from "@/entities/instructor/questions/questionAuthoring.constants";
import {
  canReadQuestion,
  resolveQuestionRevision,
} from "@/entities/instructor/questions/questionAuthoring.selectors";
import { validateQuestionPayload } from "@/entities/instructor/questions/questionAuthoring.validation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import type { QuestionDialogTarget } from "../questions/QuestionActionDialog";
const ActionDialog = dynamic(() =>
  import("../questions/QuestionActionDialog").then((module) => module.QuestionActionDialog),
);
export function InstructorAssessmentPage({ assessmentId }: { assessmentId: string }) {
  const t = useTranslations("instructor.questions");
  const tRoot = useTranslations("instructor");
  const preview = useInstructorPreview();
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [availableId, setAvailableId] = useState("");
  const [target, setTarget] = useState<QuestionDialogTarget | null>(null);
  const course = preview.model.courses.find(
    (item) =>
      preview.canRead(item) &&
      instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.QUESTION_READ) &&
      item.versioning.assessments.some((assessment) => assessment.id === assessmentId),
  );
  const assessment = course?.versioning.assessments.find((item) => item.id === assessmentId);
  if (!course || !assessment)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const selected = assessment.questionRevisionIds.map((id) => resolveQuestionRevision(preview.model, id));
  const missing = selected.some(
    (item) => !item || !canReadQuestion(preview.model, preview.persona, item.question, preview.userId),
  );
  if (missing)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const canReplace =
    Boolean(course.versioning.draft) &&
    instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.ASSESSMENT_WRITE) &&
    instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.ANSWER_READ);
  const available = preview.model.questionBank
    .filter(
      (question) =>
        question.courseSlug === course.course.slug &&
        canReadQuestion(preview.model, preview.persona, question, preview.userId) &&
        !selected.some((entry) => entry?.question.id === question.id),
    )
    .flatMap((question) =>
      question.revisions
        .filter((revision) => validateQuestionPayload(revision.payload) === null)
        .map((revision) => ({ question, revision })),
    );
  const candidate = available.find((entry) => entry.revision.id === availableId);
  const total = selected.reduce((sum, item) => sum + (item?.revision.payload.points ?? 0), 0);
  return (
    <div className="mx-auto flex w-full max-w-4xl min-w-0 flex-col gap-5">
      <header>
        <Button
          size="sm"
          variant="ghost"
          label={tRoot("versions.back")}
          href={STUDIO_ROUTES.studioCourse(course.course.slug)}
        />
        <p className="mt-4 text-xs text-fg-muted">{course.course.title}</p>
        <h1 className="mt-1 text-2xl font-semibold break-words">{assessment.title}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("assessmentNote")}</p>
      </header>
      <p className="rounded-control border border-border bg-info-subtle p-4 text-sm">
        {t("assessmentSummary", { count: selected.length, points: total })}
      </p>
      <ol className="space-y-3">
        {selected.map((entry) => {
          if (!entry) return null;
          const alternatives = entry.question.revisions.filter((item) => item.id !== entry.revision.id);
          const candidate = alternatives.find((item) => item.id === choices[entry.revision.id]);
          return (
            <li key={entry.revision.id} className="min-w-0 rounded-card border border-border bg-surface p-4">
              <h2 className="text-base font-semibold break-words">{entry.revision.payload.prompt}</h2>
              <p className="mt-2 text-xs text-fg-muted">
                {t("selectedSummary", {
                  number: entry.revision.number,
                  points: entry.revision.payload.points,
                })}
              </p>
              <Button
                className="mt-3"
                size="sm"
                variant="secondary"
                label={t("viewSelected")}
                href={STUDIO_ROUTES.studioQuestion(entry.question.id)}
                onClick={() => preview.selectQuestionRevision(entry.question, entry.revision.id)}
              />
              {canReplace ? (
                <Button
                  className="mt-3 ml-2"
                  size="sm"
                  variant="ghost"
                  label={t("removeFromDraft")}
                  onClick={() => {
                    const draft = course.versioning.draft;
                    if (draft)
                      setTarget({
                        kind: QUESTION_ACTIONS.REMOVE,
                        courseSlug: course.course.slug,
                        draftId: draft.id,
                        assessmentId,
                        revisionId: entry.revision.id,
                      });
                  }}
                />
              ) : null}
              {canReplace && alternatives.length ? (
                <div className="mt-4 border-t border-border pt-4">
                  <Selector
                    label={t("replaceWith")}
                    value={candidate?.id ?? ""}
                    placeholder={t("selectRevision")}
                    options={alternatives.map((item) => ({
                      value: item.id,
                      label: t("revisionNumber", { number: item.number }),
                    }))}
                    onChange={(id) => setChoices((previous) => ({ ...previous, [entry.revision.id]: id }))}
                  />
                  <Button
                    className="mt-3"
                    size="sm"
                    variant="primary"
                    label={t("reviewReplace")}
                    isDisabled={!candidate}
                    onClick={() => {
                      const draft = course.versioning.draft;
                      if (draft && candidate)
                        setTarget({
                          kind: QUESTION_ACTIONS.PIN,
                          courseSlug: course.course.slug,
                          draftId: draft.id,
                          assessmentId,
                          fromRevisionId: entry.revision.id,
                          toRevisionId: candidate.id,
                        });
                    }}
                  />
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      {!selected.length ? (
        <EmptyState title={t("emptyAssessment")} description={t("emptyAssessmentNote")} />
      ) : null}
      {canReplace ? (
        <section className="min-w-0 rounded-card border border-border bg-surface p-4">
          <h2 className="font-semibold">{t("addToDraft")}</h2>
          {available.length ? (
            <div className="mt-3">
              <Selector
                label={t("availableQuestion")}
                value={candidate?.revision.id ?? ""}
                options={available.map((entry) => ({
                  value: entry.revision.id,
                  label: t("pinnedQuestion", {
                    prompt: entry.revision.payload.prompt,
                    number: entry.revision.number,
                  }),
                }))}
                onChange={setAvailableId}
                hasSearch
                searchPlaceholder={t("search")}
              />
              <Button
                className="mt-3"
                size="sm"
                variant="primary"
                label={t("reviewAdd")}
                isDisabled={!candidate}
                onClick={() => {
                  const draft = course.versioning.draft;
                  if (draft && candidate)
                    setTarget({
                      kind: QUESTION_ACTIONS.ADD,
                      courseSlug: course.course.slug,
                      draftId: draft.id,
                      assessmentId,
                      revisionId: candidate.revision.id,
                    });
                }}
              />
            </div>
          ) : (
            <p className="mt-2 text-sm text-fg-muted">{t("noAvailable")}</p>
          )}
        </section>
      ) : null}
      <section className="rounded-card border border-border bg-surface p-4">
        <h2 className="font-semibold">{t("earlierEditions")}</h2>
        <p className="mt-2 text-sm text-fg-muted">{t("pinsNote")}</p>
        <ul className="mt-3 space-y-2">
          {course.versioning.history.map((version) => {
            const old = version.content.assessments.find((item) => item.id === assessmentId);
            if (!old) return null;
            return (
              <li key={version.id} className="rounded-control bg-canvas p-3 text-sm">
                <h3 className="font-medium">{tRoot("versions.number", { number: version.number })}</h3>
                <ul className="mt-2 space-y-1 text-xs text-fg-muted">
                  {old.questionRevisionIds.map((id) => {
                    const entry = resolveQuestionRevision(preview.model, id);
                    return entry ? (
                      <li key={id}>
                        {t("pinnedQuestion", {
                          prompt: entry.revision.payload.prompt,
                          number: entry.revision.number,
                        })}
                      </li>
                    ) : null;
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </section>
      <p className="text-xs text-fg-muted">{t("assessmentPolicyNote")}</p>
      {target ? <ActionDialog target={target} onClose={() => setTarget(null)} /> : null}
    </div>
  );
}
