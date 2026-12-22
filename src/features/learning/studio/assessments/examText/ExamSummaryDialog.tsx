"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { INSTRUCTOR_PERSONAS } from "@/entities/instructor/model/instructor.constants";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { mapExamToBank } from "@/entities/learning/examText/examText.bank";
import { EXAM_QUESTION_TYPES as Q, EXAM_SAVE_ERRORS } from "@/entities/learning/examText/examText.constants";
import type { ExamDraft, ExamInfo } from "@/entities/learning/examText/examText.types";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";
import { CircleCheck, TriangleAlert } from "@/ui/icons/lucide";

const DIALOG_WIDTH = 560;

/** What a builder session remembers about its saved exam, so the next save is a new revision. */
export type SavedExam = { assessmentId: string; revision: number };

export function ExamSummaryDialog({
  title,
  draft,
  info,
  draftId,
  saved,
  onReveal,
  onSaved,
  onClose,
}: {
  title: string;
  draft: ExamDraft;
  info: ExamInfo;
  draftId: string;
  saved: SavedExam | null;
  onReveal: (line: number) => void;
  onSaved: (saved: SavedExam, message: string) => void;
  onClose: () => void;
}) {
  const t = useTranslations("examBuilder");
  const tBank = useTranslations("teaching.banks");
  const tErrors = useTranslations("instructor.errors");
  const preview = useInstructorPreview();
  const router = useRouter();
  const [newBankName, setNewBankName] = useState<string | null>(null);
  const [error, setError] = useState<InstructorError | typeof EXAM_SAVE_ERRORS.QUESTIONS | null>(null);
  const actor = preview.contentActor(CONTENT_AREAS.TEACHING);
  const banks = preview.model.questionBanks.filter((bank) =>
    canWriteQuestionBank(actor.persona, bank, actor.userId),
  );
  const bank = banks.find((item) => item.id === preview.selectedBanks[CONTENT_AREAS.TEACHING]);
  const mayCreateBank = actor.persona === INSTRUCTOR_PERSONAS.PERSONAL;
  const subject = info.subject.trim();
  const blocked = useMemo(() => mapExamToBank(draft.questions, subject || "-").issues, [draft, subject]);
  const examTitle = title.trim();
  const isFirstBank = mayCreateBank && !banks.length;
  const canSave = Boolean((bank || isFirstBank) && examTitle && draft.questions.length && !blocked.length);
  function createBank() {
    const name = (newBankName ?? "").trim();
    const result = preview.createQuestionBank({ name, subject: subject || name }, preview.generation);
    if (!result.ok) return setError(result.error);
    const known = new Set(preview.model.questionBanks.map((item) => item.id));
    const created = result.model.questionBanks.find((item) => !known.has(item.id));
    if (created) preview.selectQuestionBank(created.id, CONTENT_AREAS.TEACHING);
    setNewBankName(null);
    setError(null);
  }
  function save(assign: boolean) {
    if (!bank && !isFirstBank) return;
    const result = preview.saveExam(
      {
        draftId,
        bankId: bank?.id ?? "",
        newBank: isFirstBank
          ? { name: tBank("defaultName"), subject: subject || tBank("defaultSubject") }
          : undefined,
        rubricLabel: t("summary.essayRubric"),
        assessmentId: saved?.assessmentId ?? null,
        expectedRevision: saved?.revision ?? 0,
        title: examTitle,
        subject,
        questions: draft.questions,
      },
      preview.generation,
    );
    if (!result.ok) return setError(result.error);
    const revision =
      result.model.standaloneAssessments.find((item) => item.id === result.assessmentId)?.revision ?? 1;
    const savedBankId = result.model.standaloneAssessments
      .find((item) => item.id === result.assessmentId)
      ?.revisions.at(-1)?.bankId;
    if (savedBankId) preview.selectQuestionBank(savedBankId, CONTENT_AREAS.TEACHING);
    setError(null);
    onSaved(
      { assessmentId: result.assessmentId, revision },
      revision > 1
        ? t("summary.savedRevision", { title: examTitle, number: revision })
        : t("summary.saved", { title: examTitle }),
    );
    if (assign) router.push(STUDIO_ROUTES.studioNewSessionFor(result.assessmentId));
  }
  const flagged = draft.questions.filter((question) => question.issues.length);
  const stats = [
    { label: t("summary.parts"), value: draft.sections.length },
    { label: t("summary.questions"), value: draft.questions.length },
    { label: t("summary.points"), value: draft.totalPoints },
    { label: t("summary.issues"), value: draft.issues.length },
  ];
  return (
    <Dialog isOpen width={DIALOG_WIDTH} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader title={t("summary.title")} subtitle={title} onOpenChange={() => onClose()} />
      <div className="flex flex-col gap-5 p-5">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-control bg-surface-sunken px-3 py-2.5">
              <dt className="text-xs text-fg-muted">{stat.label}</dt>
              <dd className="mt-0.5 text-xl font-semibold text-fg tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-fg">{t("summary.byType")}</span>
          <ul className="flex flex-col divide-y divide-border rounded-control border border-border">
            {Object.values(Q).map((type) => (
              <li key={type} className="flex items-center justify-between px-3 py-2 text-sm">
                <span className="text-fg">{t(`types.${type}`)}</span>
                <span className="text-fg-muted tabular-nums">
                  {draft.questions.filter((question) => question.type === type).length}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {flagged.length ? (
          <div className="flex flex-col gap-2 rounded-control bg-warning-subtle p-3">
            <span className="flex items-start gap-2 text-sm text-fg">
              <Icon icon={TriangleAlert} size="sm" className="mt-0.5 shrink-0 text-warning" />
              {t("summary.issuesWarning", { count: flagged.length })}
            </span>
            <span className="flex flex-wrap gap-2 pl-6">
              {flagged.map((question) => (
                <Button
                  key={question.key}
                  size="sm"
                  variant="secondary"
                  label={t("question.number", { number: question.index + 1 })}
                  onClick={() => onReveal(question.startLine)}
                />
              ))}
            </span>
          </div>
        ) : (
          <span className="flex items-start gap-2 rounded-control bg-success-subtle p-3 text-sm text-fg">
            <Icon icon={CircleCheck} size="sm" className="mt-0.5 shrink-0 text-success" />
            {t("summary.readyNote")}
          </span>
        )}
        {blocked.length ? (
          <div className="flex flex-col gap-2 rounded-control bg-warning-subtle p-3">
            <span className="text-sm font-medium text-fg">{t("summary.blocked.title")}</span>
            <ul className="flex flex-col gap-1 text-sm text-fg-muted">
              {blocked.map((issue) => (
                <li key={issue.questionKey}>
                  {t("question.number", { number: issue.number })}: {t(`summary.blocked.${issue.code}`)}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {isFirstBank ? (
          <p className="text-sm text-fg-muted">{t("summary.bank.first", { name: tBank("defaultName") })}</p>
        ) : (
          <div className="flex flex-col gap-3">
            <Selector
              label={t("summary.bank.label")}
              value={bank?.id ?? ""}
              options={[
                { value: "", label: t("summary.bank.placeholder") },
                ...banks.map((item) => ({ value: item.id, label: item.name })),
              ]}
              onChange={(id) => preview.selectQuestionBank(id, CONTENT_AREAS.TEACHING)}
            />
            <p className="text-xs text-fg-muted">{t("summary.bank.hint")}</p>
            {newBankName !== null ? (
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1">
                  <TextInput label={t("summary.bank.name")} value={newBankName} onChange={setNewBankName} />
                </div>
                <Button
                  variant="primary"
                  label={t("summary.bank.createAction")}
                  isDisabled={!newBankName.trim()}
                  onClick={createBank}
                />
                <Button
                  variant="ghost"
                  label={t("summary.bank.cancel")}
                  onClick={() => setNewBankName(null)}
                />
              </div>
            ) : mayCreateBank ? (
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  label={t("summary.bank.create")}
                  onClick={() => setNewBankName("")}
                />
              </div>
            ) : null}
          </div>
        )}
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error === EXAM_SAVE_ERRORS.QUESTIONS ? t("summary.errors.examQuestions") : tErrors(error)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" label={t("summary.back")} onClick={onClose} />
          <Button
            variant="secondary"
            label={t("summary.save")}
            isDisabled={!canSave}
            onClick={() => save(false)}
          />
          <Button
            variant="primary"
            label={t("summary.saveAndAssign")}
            isDisabled={!canSave}
            onClick={() => save(true)}
          />
        </div>
      </div>
    </Dialog>
  );
}
