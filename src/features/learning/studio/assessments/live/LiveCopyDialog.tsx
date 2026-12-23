"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { QUESTION_BANK_ERROR_MESSAGES } from "@/entities/questionBank/questionBank.constants";
import { useCopyQuestions, useCreateExam, useExams } from "@/entities/questionBank/questionBank.queries";
import type { ExamView } from "@/entities/questionBank/questionBank.types";
import { useRouter } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";

import { PickRow } from "./PickRow";

const DIALOG_WIDTH = 640;
const NEW_EXAM = "new";

/** Takes chosen questions of an exam into another exam (its next version) or into a new one. */
export function LiveCopyDialog({ source, onClose }: { source: ExamView; onClose: () => void }) {
  const t = useTranslations("instructor.live.copy"),
    tFrom = useTranslations("examBuilder"),
    tSaved = useTranslations("examBuilder.fromSaved"),
    tRoot = useTranslations();
  const router = useRouter();
  const exams = useExams();
  const copy = useCopyQuestions(),
    create = useCreateExam();
  const attempt = useAttemptKey(`copy:${source.id}`, "exam-copy");
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [targetId, setTargetId] = useState(NEW_EXAM);
  const [title, setTitle] = useState(tSaved("copyTitle", { title: source.title }));
  const targets =
    exams.data?.pages.flatMap((page) => page.items).filter((item) => item.id !== source.id) ?? [];
  const items = source.sections.flatMap((section) => section.items);
  const chosen = items.filter((item) => picked.has(item.question.revisionId));
  const failure = copy.error ?? create.error;
  const open = (exam: ExamView) => router.push(STUDIO_ROUTES.studioExam(exam.id));

  function toggle(id: string, on: boolean) {
    const next = new Set(picked);
    if (on) next.add(id);
    else next.delete(id);
    setPicked(next);
  }

  function submit() {
    const target = targets.find((item) => item.id === targetId);
    if (target) {
      copy.mutate(
        {
          targetId: target.id,
          revision: target.revision ?? 1,
          sourceQuestionSetId: source.id,
          questionRevisionIds: chosen.map((item) => item.question.revisionId),
        },
        { onSuccess: open },
      );
      return;
    }
    create.mutate(
      {
        key: attempt.current(),
        exam: {
          bankId: source.bankId,
          title,
          subject: source.subject,
          essayRubricLabel: source.essayRubricLabel,
          sections: [
            {
              title: "",
              items: chosen.map((item) => ({
                questionRevisionId: item.question.revisionId,
                points: item.points,
              })),
            },
          ],
        },
      },
      {
        onSuccess: (exam) => {
          attempt.settle(true);
          open(exam);
        },
        onError: (error) => attempt.settle(!isOutcomeUnknown(error)),
      },
    );
  }

  return (
    <Dialog isOpen purpose="form" width={DIALOG_WIDTH} onOpenChange={(next) => !next && onClose()}>
      <DialogHeader title={t("title")} onOpenChange={() => onClose()} />
      <div className="flex flex-col gap-4 p-5">
        <fieldset className="min-w-0 space-y-2">
          <legend className="mb-2 text-sm font-semibold">{t("pick")}</legend>
          {items.map((item) => (
            <PickRow
              key={item.question.revisionId}
              text={item.question.prompt}
              isPicked={picked.has(item.question.revisionId)}
              onToggle={() => toggle(item.question.revisionId, !picked.has(item.question.revisionId))}
            />
          ))}
        </fieldset>
        <Selector
          label={t("target")}
          value={targetId}
          options={[
            { value: NEW_EXAM, label: t("newExam") },
            ...targets.map((item) => ({ value: item.id, label: item.title })),
          ]}
          onChange={setTargetId}
        />
        {targetId === NEW_EXAM ? <TextInput label={t("newTitle")} value={title} onChange={setTitle} /> : null}
        {failure ? (
          <p role="alert" className="text-sm text-danger">
            {getApiErrorMessage(failure, tRoot, { codeMessages: QUESTION_BANK_ERROR_MESSAGES })}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={tFrom("cancel")} onClick={onClose} />
          <Button
            variant="primary"
            label={t("submit", { count: chosen.length })}
            isLoading={copy.isPending || create.isPending}
            isDisabled={!chosen.length || (targetId === NEW_EXAM && !title.trim())}
            onClick={submit}
          />
        </div>
      </div>
    </Dialog>
  );
}
