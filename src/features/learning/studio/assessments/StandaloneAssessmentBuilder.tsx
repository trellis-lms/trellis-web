"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Selector } from "@astryxdesign/core/Selector";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { validateQuestionPayload } from "@/entities/learning/assessment/question.validation";
import { allocateScorePoints, scorePoints, sumScorePoints } from "@/entities/learning/assessment/scoring";
import { DEFINITION_ACTIONS } from "@/entities/learning/assessment/assessmentDefinition.constants";
import { QUESTION_KINDS } from "@/entities/learning/studio/studio.constants";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { Search } from "@/ui/icons/lucide";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useWorkspaceNavigation } from "../../shared/WorkspaceNavigationContext";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
const ALL_BANKS = "all";
const totalOf = (exam: StandaloneAssessment) =>
  scorePoints(Object.values(exam.revisions.at(-1)?.pointUnits ?? {}).reduce((sum, value) => sum + value, 0));

/** Builds an exam from questions already in a bank; given `editing`, publishes that exam's next version. */
export function StandaloneAssessmentBuilder({
  editing,
  onDone,
}: {
  editing?: StandaloneAssessment;
  onDone: () => void;
}) {
  const t = useTranslations("importFirst.definition"),
    tErrors = useTranslations("instructor.errors");
  const preview = useInstructorPreview(),
    navigation = useWorkspaceNavigation();
  const latest = editing?.revisions.at(-1);
  const [title, setTitle] = useState(latest?.title ?? ""),
    [total, setTotal] = useState(editing ? String(totalOf(editing)) : "10"),
    [rubricLabel, setRubricLabel] = useState(""),
    [selected, setSelected] = useState<string[]>(latest ? [...latest.questionRevisionIds] : []),
    [error, setError] = useState<InstructorError | null>(null);
  // The exam's own bank stays usable after it is archived, so its next version can still be built.
  const banks = preview.model.questionBanks.filter(
    (item) =>
      (!item.archived || item.id === latest?.bankId) &&
      canWriteQuestionBank(preview.persona, item, preview.userId),
  );
  const bankNames = new Map(banks.map((item) => [item.id, item.name]));
  const questions = preview.model.questionBank.flatMap((question) => {
    const revision = question.revisions.at(-1);
    const bankName = question.bankId ? bankNames.get(question.bankId) : undefined;
    return bankName !== undefined && revision && validateQuestionPayload(revision.payload) === null
      ? [{ question, revision, bankName }]
      : [];
  });
  const hasQuestions = (id: string) => questions.some((item) => item.question.bankId === id);
  const [bankFilter, setBankFilter] = useState(() => {
    const preferred = latest?.bankId ?? preview.selectedBanks.teaching;
    return preferred && hasQuestions(preferred) ? preferred : ALL_BANKS;
  });
  const [search, setSearch] = useState("");
  const needle = search.trim().toLocaleLowerCase();
  const shown = questions.filter(
    (item) =>
      (bankFilter === ALL_BANKS || item.question.bankId === bankFilter) &&
      item.revision.payload.prompt.toLocaleLowerCase().includes(needle),
  );
  const chosen = questions.filter((item) => selected.includes(item.revision.id));
  // A new exam is filed in the bank of its first chosen question; a revised one stays where it is.
  const examBankId = latest?.bankId ?? chosen[0]?.question.bankId;
  const allocation = allocateScorePoints(Number(total), chosen.length);
  function dirty() {
    navigation?.markDirty(STUDIO_ROUTES.studioAssessments, true);
  }
  if (!questions.length)
    return (
      <EmptyState
        title={t("noQuestions")}
        description={t("noQuestionsNote")}
        actions={
          <Button variant="primary" label={t("writeExam")} href={STUDIO_ROUTES.studioAssessmentFromText} />
        }
      />
    );
  return (
    <div className="space-y-5">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const result = preview.publishDefinition(
            {
              kind: DEFINITION_ACTIONS.PUBLISH,
              assessmentId: editing?.id ?? null,
              expectedRevision: editing?.revision ?? 0,
              bankId: examBankId ?? "",
              title,
              totalPoints: Number(total),
              questionRevisionIds: chosen.map((item) => item.revision.id),
              rubricLabel,
            },
            preview.generation,
          );
          if (result.ok) {
            navigation?.markDirty(STUDIO_ROUTES.studioAssessments, false);
            onDone();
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
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <TextInput
            type="search"
            label={t("search")}
            startIcon={Search}
            value={search}
            onChange={setSearch}
          />
          <Selector
            label={t("bank")}
            value={bankFilter}
            onChange={setBankFilter}
            options={[
              { value: ALL_BANKS, label: t("allBanks") },
              ...banks.map((item) => ({ value: item.id, label: item.name })),
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm text-fg-muted">
            {t("selected", { count: chosen.length })}
          </p>
          <Button
            variant="ghost"
            size="sm"
            label={t("selectShown")}
            isDisabled={!shown.length}
            onClick={() => {
              setSelected((ids) => [...new Set([...ids, ...shown.map((item) => item.revision.id)])]);
              dirty();
            }}
          />
        </div>
        {shown.length ? (
          <ul className="max-h-80 space-y-3 overflow-y-auto rounded-control border border-border p-4">
            {shown.map((item) => (
              <li key={item.revision.id} className="break-words">
                <CheckboxInput
                  label={item.revision.payload.prompt}
                  description={item.bankName}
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
        ) : (
          <EmptyState
            isCompact
            title={t("noMatch")}
            actions={
              <Button
                variant="secondary"
                size="sm"
                label={t("showAll")}
                onClick={() => {
                  setSearch("");
                  setBankFilter(ALL_BANKS);
                }}
              />
            }
          />
        )}
        {examBankId ? (
          <p className="text-sm text-fg-muted">{t("filedIn", { name: bankNames.get(examBankId) ?? "" })}</p>
        ) : null}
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
          <Button variant="secondary" label={t("cancel")} onClick={onDone} />
          <Button
            variant="primary"
            type="submit"
            label={t(editing ? "publishVersion" : "publish")}
            isDisabled={!title.trim() || !allocation}
          />
        </div>
      </form>
    </div>
  );
}
