"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Selector } from "@astryxdesign/core/Selector";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { INSTRUCTOR_CAPABILITIES } from "@/entities/instructor/model/instructor.constants";
import { instructorCan } from "@/entities/instructor/model/instructor.preview";
import {
  QUESTION_ACTIONS,
  QUESTION_USE_KINDS,
} from "@/entities/instructor/questions/questionAuthoring.constants";
import {
  canReadQuestion,
  questionRevisionFrozen,
  questionUses,
} from "@/entities/instructor/questions/questionAuthoring.selectors";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { editableQuestionKind } from "@/entities/instructor/questions/questionAuthoring.validation";
import { formatDateTime } from "@/shared/lib/format";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { QuestionAuthoringForm } from "@/features/learning/shared/content/QuestionAuthoringForm";
import { QuestionPayloadView } from "@/features/learning/shared/content/QuestionPayloadView";
const ActionDialog = dynamic(() =>
  import("./QuestionActionDialog").then((module) => module.QuestionActionDialog),
);
export function InstructorQuestionDetail({ questionId }: { questionId: string }) {
  const t = useTranslations("instructor.questions");
  const tImport = useTranslations("importFirst.import");
  const tRoot = useTranslations("instructor");
  const locale = useLocale();
  const preview = useInstructorPreview();
  const [revise, setRevise] = useState(false);
  const [compareId, setCompareId] = useState("");
  const question = preview.model.questionBank.find(
    (item) => item.id === questionId && canReadQuestion(preview.model, preview.persona, item, preview.userId),
  );
  if (!question)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const revision = question.revisions.find((item) => item.id === preview.selectedQuestionRevision(question));
  if (!revision)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const allUses = questionUses(preview.model, revision.id);
  const frozen = questionRevisionFrozen(preview.model, revision.id);
  const showAnswers = instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.ANSWER_READ);
  const writable =
    instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.QUESTION_WRITE) &&
    showAnswers &&
    (!question.bankId ||
      preview.model.questionBanks.some(
        (bank) => bank.id === question.bankId && canWriteQuestionBank(preview.persona, bank, preview.userId),
      ));
  const supported = editableQuestionKind(revision.payload.kind);
  const existingDraft = question.revisions.find((item) => !questionRevisionFrozen(preview.model, item.id));
  const compared =
    question.revisions.find((item) => item.id === compareId) ??
    question.revisions.find((item) => item.id !== revision.id) ??
    revision;
  const uses = allUses.filter(
    (use) =>
      (use.kind === QUESTION_USE_KINDS.STANDALONE &&
        preview.model.standaloneAssessments.some(
          (item) => item.id === use.assessmentId && item.ownerId === preview.userId,
        )) ||
      preview.model.courses.some((item) => item.course.slug === use.courseSlug && preview.canRead(item)),
  );
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <header>
        <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioQuestionBank} />
        <h1 className="mt-4 text-2xl font-semibold">{t("detailTitle")}</h1>
        <p className="mt-1 text-sm text-fg-muted">
          {preview.model.questionBanks.find((bank) => bank.id === question.bankId)?.name ??
            preview.model.courses.find((item) => item.course.slug === question.courseSlug)?.course.title}
        </p>
      </header>
      <section className="min-w-0 rounded-card border border-border bg-surface p-4">
        <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <Selector
            label={t("selectedRevision")}
            value={revision.id}
            options={question.revisions.map((item) => ({
              value: item.id,
              label: t("revisionEntry", {
                number: item.number,
                state: t(questionRevisionFrozen(preview.model, item.id) ? "frozen" : "draft"),
              }),
            }))}
            onChange={(id) => preview.selectQuestionRevision(question, id)}
          />
          <Badge variant={frozen ? "info" : "neutral"} label={t(frozen ? "frozen" : "draft")} />
        </div>
        <p className="mt-3 text-xs leading-relaxed text-fg-muted">
          {t(!supported ? "unsupportedNote" : !writable ? "readOnly" : frozen ? "frozenNote" : "draftNote")}
        </p>
        {writable && frozen && supported ? (
          <div className="mt-3">
            {existingDraft ? (
              <Button
                size="sm"
                variant="secondary"
                label={t("openDraft")}
                onClick={() => preview.selectQuestionRevision(question, existingDraft.id)}
              />
            ) : (
              <Button size="sm" variant="primary" label={t("newRevision")} onClick={() => setRevise(true)} />
            )}
          </div>
        ) : null}
      </section>
      <section className="min-w-0 rounded-card border border-border bg-surface p-5">
        {revision.importSource ? (
          <p className="mb-4 text-xs break-words text-fg-muted">
            {tImport("provenance", {
              id: revision.importSource.localId,
              location: revision.importSource.location,
              receipt: revision.importSource.receiptId,
            })}
          </p>
        ) : null}
        {writable && !frozen && supported ? (
          <QuestionAuthoringForm
            key={revision.id}
            draft={preview.questionDraft(question, revision)}
            question={question}
            revision={revision}
          />
        ) : (
          <>
            <QuestionPayloadView payload={revision.payload} showAnswers={showAnswers} />
          </>
        )}
      </section>
      <section className="rounded-card border border-border bg-surface p-4">
        <h2 className="text-base font-semibold">{t("usedBy")}</h2>
        <p className="mt-1 text-xs text-fg-muted">{t("pinsNote")}</p>
        {uses.length ? (
          <ul className="mt-3 space-y-2">
            {uses.map((use) => (
              <li key={use.id} className="rounded-control border border-border p-3 text-sm">
                <p>{use.title}</p>
                <p className="mt-1 text-xs text-fg-muted">
                  {t(`useKinds.${use.kind}`)}
                  {use.versionNumber ? t("inEdition", { number: use.versionNumber }) : null}
                </p>
                {use.kind === QUESTION_USE_KINDS.ASSESSMENT && use.assessmentId ? (
                  <Button
                    className="mt-2"
                    size="sm"
                    variant="secondary"
                    label={t("openAssessment")}
                    href={STUDIO_ROUTES.studioAssessment(use.assessmentId)}
                  />
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-fg-muted">{t(frozen ? "sealedNote" : "notUsed")}</p>
        )}
      </section>
      {question.revisions.length > 1 ? (
        <details className="min-w-0 rounded-card border border-border bg-surface p-4">
          <summary className="cursor-pointer font-semibold">{t("compare")}</summary>
          <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-2">
            <div className="min-w-0 rounded-control border border-border p-3">
              <Selector
                label={t("compareFrom")}
                value={compared.id}
                options={question.revisions.map((item) => ({
                  value: item.id,
                  label: t("revisionNumber", { number: item.number }),
                }))}
                onChange={setCompareId}
              />
              <div className="mt-4">
                <QuestionPayloadView payload={compared.payload} showAnswers={showAnswers} />
              </div>
            </div>
            <div className="min-w-0 rounded-control border border-border p-3">
              <h3 className="mb-4 text-sm font-semibold">
                {t("revisionNumber", { number: revision.number })}
              </h3>
              <QuestionPayloadView payload={revision.payload} showAnswers={showAnswers} />
            </div>
          </div>
        </details>
      ) : (
        <p className="text-xs text-fg-muted">{t("noComparison")}</p>
      )}
      <details className="rounded-card border border-border bg-surface p-4">
        <summary className="cursor-pointer font-semibold">{t("history")}</summary>
        <ol className="mt-3 space-y-3">
          {question.revisions.map((item) => (
            <li key={item.id} className="border-l-2 border-border pl-3">
              <h3 className="text-sm font-semibold">{t("revisionNumber", { number: item.number })}</h3>
              <p className="mt-1 text-sm">{item.summary}</p>
              <p className="mt-1 text-xs text-fg-muted">
                {t("historyBy", { name: item.author, date: formatDateTime(item.at, locale) })}
              </p>
            </li>
          ))}
        </ol>
      </details>
      {revise ? (
        <ActionDialog
          target={{ kind: QUESTION_ACTIONS.REVISE, questionId: question.id, revisionId: revision.id }}
          onClose={() => setRevise(false)}
        />
      ) : null}
    </div>
  );
}
export function InstructorNewQuestion() {
  const t = useTranslations("instructor.questions");
  const tBank = useTranslations("teaching.banks");
  const tFoundation = useTranslations("importFirst.foundation");
  const preview = useInstructorPreview();
  const bank = preview.model.questionBanks.find(
    (item) =>
      item.id === preview.selectedBanks.teaching &&
      canWriteQuestionBank(preview.persona, item, preview.userId),
  );
  if (
    !bank ||
    !instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.QUESTION_WRITE) ||
    !instructorCan(preview.persona, INSTRUCTOR_CAPABILITIES.ANSWER_READ)
  )
    return (
      <EmptyState
        title={tFoundation("selectBank")}
        description={tBank("description")}
        actions={
          <Button variant="secondary" href={STUDIO_ROUTES.studioQuestionBank} label={tBank("create")} />
        }
      />
    );
  return (
    <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5">
      <header>
        <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioQuestionBank} />
        <h1 className="mt-4 text-2xl font-semibold">{t("createTitle")}</h1>
        <p className="mt-2 text-sm text-fg-muted">{t("subsetNote")}</p>
      </header>
      <section className="rounded-card border border-border bg-surface p-5">
        <QuestionAuthoringForm draft={preview.newQuestionDraft()} />
      </section>
    </div>
  );
}
