"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import { KEY_TERM_ACTIONS } from "@/entities/learning/assessment/examKeyTerms.constants";
import { keyTermErrorKey, type KeyTermErrorKey } from "@/entities/learning/assessment/examKeyTerms.selectors";
import type { ExamKeyTerm, KeyTermDraft } from "@/entities/learning/assessment/examKeyTerms.types";
import { PARTS_OF_SPEECH, isPartOfSpeech } from "@/entities/learning/review/review.constants";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

/** One key term, to add or to change. The entity validates; the dialog only shows what it answers. */
export function ExamKeyTermDialog({
  exam,
  term,
  onClose,
}: {
  exam: StandaloneAssessment;
  term: ExamKeyTerm | null;
  onClose: () => void;
}) {
  const t = useTranslations("instructor.exams.keyTerms"),
    tErrors = useTranslations("instructor.errors"),
    preview = useInstructorPreview();
  const [draft, setDraft] = useState<KeyTermDraft>({
      word: term?.word ?? "",
      meaning: term?.meaning ?? "",
      partOfSpeech: term?.partOfSpeech ?? null,
      example: term?.example ?? "",
    }),
    [generation] = useState(preview.generation),
    [error, setError] = useState<KeyTermErrorKey | null>(null);
  const close = (open: boolean) => {
    if (!open) onClose();
  };

  return (
    <Dialog isOpen onOpenChange={close} purpose="form">
      <DialogHeader title={t(term ? "editTitle" : "addTitle")} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          const result = preview.applyKeyTerm(
            term
              ? {
                  kind: KEY_TERM_ACTIONS.EDIT,
                  assessmentId: exam.id,
                  termId: term.id,
                  expectedRevision: term.revision,
                  term: draft,
                }
              : { kind: KEY_TERM_ACTIONS.ADD, assessmentId: exam.id, term: draft },
            generation,
          );
          if (result.ok) onClose();
          else setError(keyTermErrorKey(result.error));
        }}
      >
        <TextInput
          label={t("word")}
          value={draft.word}
          onChange={(word) => setDraft({ ...draft, word })}
          isRequired
          hasAutoFocus
          autoComplete="off"
        />
        <TextInput
          label={t("meaning")}
          value={draft.meaning}
          onChange={(meaning) => setDraft({ ...draft, meaning })}
          isRequired
          autoComplete="off"
        />
        <Selector
          label={t("partOfSpeech")}
          placeholder={t("partOfSpeechNone")}
          value={draft.partOfSpeech}
          onChange={(value: string | null) =>
            setDraft({ ...draft, partOfSpeech: value && isPartOfSpeech(value) ? value : null })
          }
          options={PARTS_OF_SPEECH.map((part) => ({ value: part, label: t(`pos.${part}`) }))}
          hasClear
          isOptional
        />
        <TextArea
          label={t("example")}
          value={draft.example}
          onChange={(example) => setDraft({ ...draft, example })}
          isOptional
        />
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {tErrors(error)}
          </p>
        ) : null}
        <span className="flex justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant="primary"
            label={t(term ? "saveEdit" : "saveAdd")}
            isDisabled={!draft.word.trim() || !draft.meaning.trim()}
          />
        </span>
      </form>
    </Dialog>
  );
}
