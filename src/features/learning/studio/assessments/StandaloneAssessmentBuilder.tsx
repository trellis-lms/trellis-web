"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import {
  canWriteQuestionBank,
  canReadQuestionBank,
} from "@/entities/instructor/questions/questionBank.preview";
import { validateQuestionPayload } from "@/entities/learning/assessment/question.validation";
import { allocateScorePoints, scorePoints, sumScorePoints } from "@/entities/learning/assessment/scoring";
import { DEFINITION_ACTIONS } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useWorkspaceNavigation } from "../../shared/WorkspaceNavigationContext";
import { QuestionBankManager } from "../../shared/content/QuestionBankManager";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
export function StandaloneAssessmentBuilder() {
  const t = useTranslations("importFirst.definition"),
    tFoundation = useTranslations("importFirst.foundation"),
    tErrors = useTranslations("instructor.errors");
  const preview = useInstructorPreview(),
    navigation = useWorkspaceNavigation();
  const [title, setTitle] = useState(""),
    [total, setTotal] = useState("10"),
    [rubricLabel, setRubricLabel] = useState(""),
    [selected, setSelected] = useState<string[]>([]),
    [editing, setEditing] = useState<StandaloneAssessment | null>(null),
    [error, setError] = useState<InstructorError | null>(null),
    [saved, setSaved] = useState(false);
  const bank = preview.model.questionBanks.find(
    (item) =>
      item.id === preview.selectedBanks.teaching &&
      canWriteQuestionBank(preview.persona, item, preview.userId),
  );
  const questions = preview.model.questionBank
    .filter((item) => item.bankId === bank?.id)
    .flatMap((question) => {
      const revision = question.revisions.at(-1);
      return revision && validateQuestionPayload(revision.payload) === null ? [{ question, revision }] : [];
    });
  const chosen = questions.filter((item) => selected.includes(item.revision.id));
  const allocation = allocateScorePoints(Number(total), chosen.length);
  const definitions = preview.model.standaloneAssessments.filter(
    (item) =>
      item.ownerId === preview.userId &&
      preview.model.questionBanks.some(
        (bank) => bank.scope === item.scope && canReadQuestionBank(preview.persona, bank, preview.userId),
      ),
  );
  function dirty() {
    navigation?.markDirty(STUDIO_ROUTES.studioAssessments, true);
    setSaved(false);
  }
  function clear() {
    setTitle("");
    setSelected([]);
    setEditing(null);
    setError(null);
    navigation?.markDirty(STUDIO_ROUTES.studioAssessments, false);
  }
  return (
    <section className="space-y-5 rounded-card border border-border bg-surface p-5">
      <header>
        <h2 className="text-xl font-semibold">{t("title")}</h2>
        <p className="mt-2 text-sm text-fg-muted">{t("description")}</p>
      </header>
      <QuestionBankManager />
      {bank ? (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const result = preview.publishDefinition(
              {
                kind: DEFINITION_ACTIONS.PUBLISH,
                assessmentId: editing?.id ?? null,
                expectedRevision: editing?.revision ?? 0,
                bankId: bank.id,
                title,
                totalPoints: Number(total),
                questionRevisionIds: chosen.map((item) => item.revision.id),
                rubricLabel,
              },
              preview.generation,
            );
            if (result.ok) {
              clear();
              setSaved(true);
            } else setError(result.error);
          }}
        >
          <TextInput
            label={t("name")}
            value={title}
            onChange={(value) => {
              setTitle(value);
              dirty();
            }}
          />
          <TextInput
            label={t("total")}
            value={total}
            inputMode="decimal"
            onChange={(value) => {
              setTotal(value);
              dirty();
            }}
          />
          <p className="text-sm text-fg-muted">{t("savedTextOnly")}</p>
          <Button
            variant="ghost"
            size="sm"
            label={t("selectAll")}
            onClick={() => {
              setSelected(questions.map((item) => item.revision.id));
              dirty();
            }}
          />
          <ul className="max-h-80 space-y-3 overflow-y-auto rounded-control border border-border p-4">
            {questions.map((item) => (
              <li key={item.revision.id}>
                <CheckboxInput
                  label={item.revision.payload.prompt}
                  value={selected.includes(item.revision.id)}
                  onChange={(value) => {
                    setSelected((ids) =>
                      value ? [...ids, item.revision.id] : ids.filter((id) => id !== item.revision.id),
                    );
                    dirty();
                  }}
                />
              </li>
            ))}
          </ul>
          {chosen.some((item) => item.revision.payload.kind === QUESTION_KINDS.ESSAY) ? (
            <TextInput
              label={t("rubric")}
              value={rubricLabel}
              onChange={(value) => {
                setRubricLabel(value);
                dirty();
              }}
            />
          ) : null}
          {allocation ? (
            <div className="rounded-control bg-info-subtle p-4">
              <h3 className="font-semibold">{t("allocation")}</h3>
              <ul className="mt-2 space-y-2">
                {chosen.map((item, index) => (
                  <li key={item.revision.id} className="text-sm break-words">
                    {t("allocated", { prompt: item.revision.payload.prompt, points: allocation[index] ?? 0 })}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm font-semibold">
                {t("sum", { points: sumScorePoints(allocation) ?? 0 })}
              </p>
            </div>
          ) : (
            <p className="text-sm text-fg-muted">{t("allocationHelp")}</p>
          )}
          {error ? (
            <p role="alert" className="text-sm text-danger">
              {tErrors(error)}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            {editing ? <Button variant="secondary" label={t("cancel")} onClick={clear} /> : null}
            <Button
              variant="primary"
              type="submit"
              label={t(editing ? "publishVersion" : "publish")}
              isDisabled={!title.trim() || !allocation}
            />
          </div>
        </form>
      ) : (
        <p className="text-sm text-fg-muted">{tFoundation("selectBank")}</p>
      )}
      {saved ? (
        <p role="status" className="text-sm text-success">
          {t("saved")}
        </p>
      ) : null}
      <ul className="divide-y divide-border">
        {definitions.map((definition) => {
          const latest = definition.revisions.at(-1);
          if (!latest) return null;
          return (
            <li key={definition.id} className="space-y-3 py-4">
              <h3 className="font-semibold">{latest.title}</h3>
              <p className="text-sm text-fg-muted">
                {t("published", {
                  number: latest.number,
                  points: scorePoints(
                    Object.values(latest.pointUnits).reduce((sum, value) => sum + value, 0),
                  ),
                })}
              </p>
              <Button
                variant="secondary"
                size="sm"
                label={t("newVersion")}
                onClick={() => {
                  setEditing(definition);
                  setTitle(latest.title);
                  setSelected([...latest.questionRevisionIds]);
                  setTotal(
                    String(
                      scorePoints(Object.values(latest.pointUnits).reduce((sum, value) => sum + value, 0)),
                    ),
                  );
                  preview.selectQuestionBank(latest.bankId);
                  dirty();
                }}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
