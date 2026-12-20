"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxList, CheckboxListItem } from "@astryxdesign/core/CheckboxList";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { DEFINITION_ACTIONS } from "@/entities/learning/assessment/assessmentDefinition.constants";
import type { StandaloneAssessment } from "@/entities/learning/assessment/assessmentDefinition.types";
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { useRouter } from "@/i18n/navigation";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useInstructorPreview } from "../../shared/preview/InstructorPreviewContext";

/** Sentinel for the "a new exam" option; real exam ids never collide with it. */
const NEW_EXAM = "";

/** Takes ticked questions of an exam into another exam of the teacher (a new version) or into a new one. */
export function UseQuestionsDialog({ exam, onClose }: { exam: StandaloneAssessment; onClose: () => void }) {
  const t = useTranslations("instructor.exams.detail"),
    tErrors = useTranslations("instructor.errors"),
    router = useRouter(),
    preview = useInstructorPreview();
  const latest = exam.revisions.at(-1);
  const feedback = useMutationFeedback<string>({ success: (message) => message });
  const [picked, setPicked] = useState<string[]>([]),
    [targetId, setTargetId] = useState(NEW_EXAM),
    [title, setTitle] = useState(""),
    [generation] = useState(preview.generation),
    [error, setError] = useState<InstructorError | null>(null);
  if (!latest) return null;
  // An exam's questions all come from one bank, so only exams on this bank can receive them.
  const targets = preview.model.standaloneAssessments.flatMap((item) => {
    const revision = item.revisions.at(-1);
    return item.id !== exam.id && item.ownerId === preview.userId && revision?.bankId === latest.bankId
      ? [{ id: item.id, title: revision.title }]
      : [];
  });
  const close = (open: boolean) => {
    if (!open) onClose();
  };
  const isNew = targetId === NEW_EXAM;
  const canSubmit = picked.length > 0 && (!isNew || title.trim().length > 0);
  return (
    <Dialog isOpen onOpenChange={close} purpose="form">
      <DialogHeader title={t("useTitle")} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col gap-5 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          const result = preview.copyExamQuestions(
            {
              kind: DEFINITION_ACTIONS.COPY_QUESTIONS,
              sourceAssessmentId: exam.id,
              questionRevisionIds: latest.questionRevisionIds.filter((id) => picked.includes(id)),
              targetAssessmentId: isNew ? null : targetId,
              newTitle: title.trim(),
            },
            generation,
          );
          if (!result.ok) return setError(result.error);
          const name = isNew
            ? title.trim()
            : (targets.find((item) => item.id === targetId)?.title ?? title.trim());
          feedback.onSuccess(t("useDone", { count: picked.length, title: name }));
          router.push(STUDIO_ROUTES.studioExam(result.assessmentId));
        }}
      >
        <p className="text-sm text-fg-muted">{t("useNote")}</p>
        <CheckboxList label={t("useQuestions")} value={picked} onChange={setPicked} isRequired hasDividers>
          {latest.questionRevisionIds.map((id, index) => (
            <CheckboxListItem
              key={id}
              value={id}
              label={`${index + 1}. ${resolveQuestionRevision(preview.model, id)?.revision.payload.prompt ?? t("missingQuestion")}`}
            />
          ))}
        </CheckboxList>
        <Selector
          label={t("useTarget")}
          description={t("useTargetNote")}
          value={targetId}
          onChange={setTargetId}
          options={[
            { value: NEW_EXAM, label: t("useNewExam") },
            ...targets.map((item) => ({ value: item.id, label: item.title })),
          ]}
        />
        {isNew ? <TextInput label={t("useNewTitle")} value={title} onChange={setTitle} isRequired /> : null}
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {tErrors(error)}
          </p>
        ) : null}
        <span className="flex justify-end gap-2">
          <Button variant="secondary" label={t("cancel")} onClick={onClose} />
          <Button type="submit" variant="primary" label={t("useConfirm")} isDisabled={!canSubmit} />
        </span>
      </form>
    </Dialog>
  );
}
