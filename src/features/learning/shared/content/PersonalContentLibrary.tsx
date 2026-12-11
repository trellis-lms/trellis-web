"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { CONTENT_AREAS } from "@/entities/instructor/questions/questionBank.constants";
import { canReadQuestion } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { canWriteQuestionBank } from "@/entities/instructor/questions/questionBank.preview";
import { useInstructorPreview } from "../../studio/shared/preview/InstructorPreviewContext";
import { QuestionBankWorkspace } from "./QuestionBankWorkspace";
import { QuestionAuthoringForm } from "./QuestionAuthoringForm";
import { QuestionPayloadView } from "./QuestionPayloadView";
const NEW_EDITOR = "new";
const ImportContent = dynamic(() => import("./ContentImportWorkspace").then((m) => m.ContentImportWorkspace));
export function PersonalContentLibrary({ onBack }: { onBack?: () => void }) {
  const t = useTranslations("importFirst.foundation"),
    preview = useInstructorPreview();
  const [editing, setEditing] = useState<string | null>(null),
    [importing, setImporting] = useState(false);
  const actor = preview.contentActor(CONTENT_AREAS.LEARNING);
  if (importing) return <ImportContent area={CONTENT_AREAS.LEARNING} onBack={() => setImporting(false)} />;
  if (!editing)
    return (
      <section className="space-y-4">
        {onBack ? <Button size="sm" variant="secondary" label={t("backToLibrary")} onClick={onBack} /> : null}
        <QuestionBankWorkspace
          area={CONTENT_AREAS.LEARNING}
          onImport={() => setImporting(true)}
          onNew={() => setEditing(NEW_EDITOR)}
          onOpen={setEditing}
        />
      </section>
    );
  const question = preview.model.questionBank.find(
      (item) => item.id === editing && canReadQuestion(preview.model, actor.persona, item, actor.userId),
    ),
    revision = question?.revisions.at(-1);
  const bank = preview.model.questionBanks.find(
    (item) => item.id === (question?.bankId ?? preview.selectedBanks.learning),
  );
  return (
    <section className="space-y-4">
      <Button variant="secondary" size="sm" label={t("backToBanks")} onClick={() => setEditing(null)} />
      {editing === NEW_EDITOR ? (
        <QuestionAuthoringForm
          area={CONTENT_AREAS.LEARNING}
          draft={preview.newQuestionDraft(undefined, CONTENT_AREAS.LEARNING)}
          onSaved={setEditing}
        />
      ) : question && revision ? (
        bank && canWriteQuestionBank(actor.persona, bank, actor.userId) && !revision.sealed ? (
          <QuestionAuthoringForm
            key={revision.id}
            area={CONTENT_AREAS.LEARNING}
            draft={preview.questionDraft(question, revision)}
            question={question}
            revision={revision}
            onSaved={setEditing}
          />
        ) : (
          <QuestionPayloadView payload={revision.payload} showAnswers />
        )
      ) : (
        <EmptyState title={t("unavailable")} />
      )}
    </section>
  );
}
