"use client";
import { RichTextRenderer } from "@/ui/editor/RichTextRenderer";
import { authoringAssets } from "@/entities/instructor/courses/authoringDocument.preview";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { choiceQuestionKind } from "@/entities/instructor/questions/questionAuthoring.validation";
import { QUESTION_KINDS as Q } from "@/entities/learning/studio/studio.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "@/entities/instructor/model/instructor.constants";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function AssessmentResponsePreview({ assessmentId }: { assessmentId: string }) {
  const tRich = useTranslations("richText");
  const t = useTranslations("instructor.assessments"),
    tQuestion = useTranslations("instructor.questions"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const [answers, setAnswers] = useState<Record<string, string[]>>({}),
    [done, setDone] = useState(false);
  const course = preview.model.courses.find(
    (item) => preview.canRead(item) && item.versioning.assessments.some((row) => row.id === assessmentId),
  );
  const assessment = course?.versioning.assessments.find((item) => item.id === assessmentId);
  if (!assessment || !instructorCan(preview.persona, C.QUESTION_READ))
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioAssessments} />
      <header>
        <p className="text-sm text-fg-brand">{t("preview")}</p>
        <h1 className="mt-2 text-2xl font-semibold">{assessment.title}</h1>
        <p className="mt-3 text-sm text-fg-muted">{t("previewNote")}</p>
      </header>
      {course && assessment.settings?.instructions ? (
        <RichTextRenderer
          value={assessment.settings.instructions}
          assets={authoringAssets(course, preview.model.revokedAuthoringAssets)}
          unavailableLabel={tRich("unavailableAsset")}
          tableLabel={tRich("table")}
        />
      ) : null}
      <ol className="space-y-4">
        {assessment.questionRevisionIds.map((id, index) => {
          const entry = resolveQuestionRevision(preview.model, id);
          if (!entry) return null;
          const payload = entry.revision.payload;
          return (
            <li key={id} className="min-w-0 rounded-card border border-border bg-surface p-5">
              <p className="text-xs font-medium text-fg-brand">
                {t("questionNumber", { number: index + 1, points: payload.points })} ·{" "}
                {tQuestion(`kinds.${payload.kind}`)}
              </p>
              <h2 className="mt-3 text-base font-semibold">{payload.prompt}</h2>
              <div className="mt-4">
                {payload.kind === Q.MULTI_CHOICE ? (
                  <div className="space-y-3">
                    {payload.options.map((option) => (
                      <CheckboxInput
                        key={option.id}
                        size="sm"
                        label={option.text}
                        value={(answers[id] ?? []).includes(option.id)}
                        onChange={(checked) => {
                          setAnswers({
                            ...answers,
                            [id]: checked
                              ? [...(answers[id] ?? []), option.id]
                              : (answers[id] ?? []).filter((value) => value !== option.id),
                          });
                          setDone(false);
                        }}
                      />
                    ))}
                  </div>
                ) : choiceQuestionKind(payload.kind) ? (
                  <Selector
                    label={t("yourAnswer")}
                    value={answers[id]?.[0] ?? ""}
                    options={payload.options.map((option) => ({ value: option.id, label: option.text }))}
                    onChange={(value) => {
                      setAnswers({ ...answers, [id]: [value] });
                      setDone(false);
                    }}
                  />
                ) : (
                  <TextArea
                    label={t("yourAnswer")}
                    value={answers[id]?.[0] ?? ""}
                    rows={payload.kind === Q.ESSAY ? 4 : 2}
                    onChange={(value) => {
                      setAnswers({ ...answers, [id]: [value] });
                      setDone(false);
                    }}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <Button variant="primary" label={t("finishPreview")} onClick={() => setDone(true)} />
      {done ? (
        <p role="status" className="rounded-control bg-info-subtle p-4 text-sm">
          {t("previewFinished")}
        </p>
      ) : null}
    </div>
  );
}
