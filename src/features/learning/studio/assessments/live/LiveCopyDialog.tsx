"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TextInput } from "@astryxdesign/core/TextInput";
import { QUESTION_BANK_ERROR_MESSAGES } from "@/entities/questionBank/questionBank.constants";
import { useCopyQuestions, useCreateExam, useExams } from "@/entities/questionBank/questionBank.queries";
import type { ExamView } from "@/entities/questionBank/questionBank.types";
import { Link, useRouter } from "@/i18n/navigation";
import { getApiErrorMessage } from "@/shared/api/errors";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";

import type { CopySource } from "./copySource";
import { PickRow } from "./PickRow";

const DIALOG_WIDTH = 640;
const NEW_EXAM = "new";

/** Takes chosen questions of an exam into another exam (its next version) or into a new one. */
export function LiveCopyDialog({ source, onClose }: { source: CopySource; onClose: () => void }) {
  const t = useTranslations("instructor.live.copy"),
    tFrom = useTranslations("examBuilder"),
    tSaved = useTranslations("examBuilder.fromSaved"),
    tShared = useTranslations("examSharing.copy"),
    tRoot = useTranslations();
  const router = useRouter();
  const exams = useExams();
  const copy = useCopyQuestions(),
    create = useCreateExam();
  const attempt = useAttemptKey(`copy:${source.id}`, "exam-copy");
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [chosenTarget, setTargetId] = useState(source.newExam ? NEW_EXAM : "");
  const [title, setTitle] = useState(tSaved("copyTitle", { title: source.title }));
  const targets =
    exams.data?.pages.flatMap((page) => page.items).filter((item) => item.id !== source.id) ?? [];
  // Without a new exam to offer, the first of the reader's own exams is the one chosen.
  const targetId = chosenTarget || (targets[0]?.id ?? "");
  const hasTarget = targetId === NEW_EXAM ? Boolean(title.trim()) : Boolean(targetId);
  const chosen = source.items.filter((item) => picked.has(item.revisionId));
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
          questionRevisionIds: chosen.map((item) => item.revisionId),
        },
        { onSuccess: open },
      );
      return;
    }
    if (!source.newExam) return;
    create.mutate(
      {
        key: attempt.current(),
        exam: {
          ...source.newExam,
          title,
          sections: [
            {
              title: "",
              items: chosen.map((item) => ({
                questionRevisionId: item.revisionId,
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
        {source.isShared ? (
          <p className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
            <Badge variant="info" label={tShared("badge")} />
            <span className="min-w-0 break-words">{source.title}</span>
          </p>
        ) : null}
        <fieldset className="min-w-0 space-y-2">
          <legend className="mb-2 text-sm font-semibold">{t("pick")}</legend>
          {source.items.map((item) => (
            <PickRow
              key={item.revisionId}
              text={item.prompt}
              isPicked={picked.has(item.revisionId)}
              onToggle={() => toggle(item.revisionId, !picked.has(item.revisionId))}
            />
          ))}
        </fieldset>
        {source.newExam || targets.length ? (
          <Selector
            label={t("target")}
            value={targetId}
            options={[
              ...(source.newExam ? [{ value: NEW_EXAM, label: t("newExam") }] : []),
              ...targets.map((item) => ({ value: item.id, label: item.title })),
            ]}
            onChange={setTargetId}
          />
        ) : exams.isPending ? (
          <div role="status" aria-label={tShared("loading")}>
            <Skeleton height={48} />
          </div>
        ) : exams.isError ? null : (
          <p className="text-sm text-fg-muted">
            {tShared("noExam")}{" "}
            <Link className="underline" href={STUDIO_ROUTES.studioAssessments}>
              {tShared("toExams")}
            </Link>
          </p>
        )}
        {targetId === NEW_EXAM ? <TextInput label={t("newTitle")} value={title} onChange={setTitle} /> : null}
        {exams.isError ? (
          <p role="alert" className="text-sm text-danger">
            {getApiErrorMessage(exams.error, tRoot)}
          </p>
        ) : null}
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
            isDisabled={!chosen.length || !hasTarget}
            onClick={submit}
          />
        </div>
      </div>
    </Dialog>
  );
}
