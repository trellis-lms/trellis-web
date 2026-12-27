"use client";

import { useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Selector } from "@astryxdesign/core/Selector";
import { examImageIds } from "@/entities/learning/examText/examImage";
import { EXAM_DRAFT_SCOPES } from "@/entities/learning/examText/examPictures";
import { mapExamToBank } from "@/entities/learning/examText/examText.bank";
import { examKeywordLocale } from "@/entities/learning/examText/examText.constants";
import { formatQuestion } from "@/entities/learning/examText/examText.edits";
import type { ExamBankEntry, ExamKeywordLocale } from "@/entities/learning/examText/examText.types";
import { MEDIA_ERROR_MESSAGES, MEDIA_LIMITS } from "@/entities/media/media.constants";
import { questionBankApi } from "@/entities/questionBank/questionBank.api";
import {
  QUESTION_BANK_ERROR_MESSAGES,
  QUESTION_PAGE_MAX,
} from "@/entities/questionBank/questionBank.constants";
import {
  examToText,
  toExamQuestion,
  toExamRequest,
  type ExtraQuestion,
} from "@/entities/questionBank/questionBank.examText";
import {
  useBanks,
  useCreateExam,
  questionBankKeys,
  useExam,
  useQuestions,
  useSaveExam,
} from "@/entities/questionBank/questionBank.queries";
import type { ExamView, QuestionView } from "@/entities/questionBank/questionBank.types";
import { useBankName } from "@/entities/questionBank/useBankName";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { ExamSummaryOverview } from "../examText/ExamSummaryOverview";
import { ExamTextBuilder, type ExamSummaryProps } from "../examText/ExamTextBuilder";
import { ExtraQuestionsEditor } from "./ExtraQuestionsEditor";
import { LiveExamBankDialog } from "./LiveExamBankDialog";
import {
  PICTURE_UPLOAD_FAILURES,
  PictureUploadError,
  useExamPictureUpload,
} from "@/features/learning/shared/examText/useExamPictureUpload";

const DIALOG_WIDTH = 560;
const SKIPPED_STATUS = "info";
const DEFAULT_POINTS = 1;

/** What of the extra questions a save would change, to tell an edit from the opened state. */
const placementOf = (extras: readonly ExtraQuestion[]) =>
  JSON.stringify(extras.map((extra) => [extra.view.revisionId, extra.points, extra.after]));

/**
 * The exam writer over the server: a new exam, the next version of `examId`, or a new exam that
 * starts from the bank questions in `questionIds`, in that order.
 */
export function LiveExamBuilder({ examId, questionIds }: { examId?: string; questionIds?: string[] }) {
  if (examId) return <ReviseExam examId={examId} />;
  return questionIds?.length ? <FromQuestions ids={questionIds} /> : <Builder />;
}

function ReviseExam({ examId }: { examId: string }) {
  const t = useTranslations("examBuilder.fromSaved");
  const exam = useExam(examId);
  if (exam.isError)
    return (
      <EmptyState
        title={t("notFound")}
        actions={<Button variant="secondary" label={t("back")} href={STUDIO_ROUTES.studioAssessments} />}
      />
    );
  // The editor takes its text once, so it waits for a fresh read rather than a cached revision.
  if (!exam.data || !exam.isFetchedAfterMount) return null;
  return <Builder saved={exam.data} />;
}

function FromQuestions({ ids }: { ids: string[] }) {
  const reads = useQueries({
    queries: ids.map((id) => ({
      queryKey: questionBankKeys.question(id),
      queryFn: ({ signal }: { signal: AbortSignal }) => questionBankApi.question(id, signal),
    })),
  });
  if (reads.some((read) => read.isPending)) return null;
  return <Builder chosen={reads.flatMap((read) => (read.data ? [read.data] : []))} />;
}

/** The editor's starting text for questions picked from a bank; the kinds it cannot hold ride along. */
function textOfQuestions(views: readonly QuestionView[], keywords: ExamKeywordLocale) {
  const blocks: string[] = [];
  const extras: ExtraQuestion[] = [];
  for (const view of views) {
    const question = toExamQuestion(view, 1, keywords);
    if (question) blocks.push(formatQuestion(question, blocks.length + 1).join("\n"));
    else extras.push({ view, points: DEFAULT_POINTS, after: blocks.length, startsSection: false });
  }
  return { text: blocks.join("\n\n"), extras };
}

function Builder({ saved, chosen }: { saved?: ExamView; chosen?: QuestionView[] }) {
  const t = useTranslations("instructor.live");
  const keywords = examKeywordLocale(useLocale());
  const bankName = useBankName();
  const banks = useBanks();
  const questions = useQuestions({ first: QUESTION_PAGE_MAX });
  // What the editor opened with: a later refetch must not change what the save compares against.
  const [opened] = useState(() => (saved ? { ...examToText(saved, keywords), exam: saved } : null));
  const [started] = useState(() => (chosen ? textOfQuestions(chosen, keywords) : null));
  // Questions taken from the bank here: editing one revises it rather than copying it.
  const [picked, setPicked] = useState<QuestionView[]>(chosen ?? []);
  const [extras, setExtras] = useState<ExtraQuestion[]>(opened?.extras ?? started?.extras ?? []);
  const [openedPlacement] = useState(() => placementOf(extras));
  const bankViews = questions.data?.pages.flatMap((page) => page.items.map((item) => item.question)) ?? [];
  const names = new Map(banks.data?.map((bank) => [bank.id, bankName(bank)]));
  // What the editor's swap button chooses from.
  const entries: ExamBankEntry[] = bankViews.flatMap((view) => {
    const question = toExamQuestion(view, 1, keywords);
    return question
      ? [
          {
            id: view.id,
            bankId: view.bankId,
            bank: names.get(view.bankId) ?? "",
            topic: view.topic ?? "",
            question,
          },
        ]
      : [];
  });
  return (
    <>
      {extras.length ? <Banner status={SKIPPED_STATUS} title={t("kept", { count: extras.length })} /> : null}
      <ExamTextBuilder
        isServerBacked
        draftScope={opened?.exam.id ?? EXAM_DRAFT_SCOPES.NEW}
        initialExam={
          opened
            ? { title: opened.exam.title, subject: opened.exam.subject ?? "", text: opened.text }
            : started
              ? { title: "", subject: "", text: started.text }
              : undefined
        }
        revising={Boolean(opened)}
        bankId={opened?.exam.bankId ?? chosen?.[0]?.bankId}
        returnHref={opened ? STUDIO_ROUTES.studioExam(opened.exam.id) : undefined}
        bankQuestions={entries}
        extraCount={extras.length}
        hasExtraChanges={Boolean(chosen?.length) || placementOf(extras) !== openedPlacement}
        renderBank={(slot) => (
          <LiveExamBankDialog
            usedPrompts={slot.usedPrompts}
            defaultBankId={opened?.exam.bankId ?? chosen?.[0]?.bankId}
            onClose={slot.onClose}
            onInsert={(views) => {
              setPicked((current) => [...current, ...views]);
              const written = views.flatMap((view) => toExamQuestion(view, 1, keywords) ?? []);
              const unwritable = views.filter((view) => !toExamQuestion(view, 1, keywords));
              setExtras((current) => [
                ...current,
                ...unwritable
                  .filter((view) => !current.some((extra) => extra.view.id === view.id))
                  .map((view) => ({ view, points: DEFAULT_POINTS, after: null, startsSection: false })),
              ]);
              slot.onInsert(written);
            }}
          />
        )}
        renderSummary={(summary) => (
          <SaveDialog
            {...summary}
            opened={opened}
            defaultBankId={chosen?.[0]?.bankId}
            extras={extras}
            onExtrasChange={setExtras}
            picked={picked}
            bankViews={bankViews}
          />
        )}
      />
    </>
  );
}

function SaveDialog({
  title,
  draft,
  info,
  onReveal,
  onClose,
  opened,
  defaultBankId,
  extras,
  onExtrasChange,
  picked,
  bankViews,
}: ExamSummaryProps & {
  opened: (ReturnType<typeof examToText> & { exam: ExamView }) | null;
  defaultBankId?: string;
  extras: readonly ExtraQuestion[];
  onExtrasChange: (extras: ExtraQuestion[]) => void;
  picked: readonly QuestionView[];
  bankViews: readonly QuestionView[];
}) {
  const t = useTranslations("examBuilder");
  const tBank = useTranslations("teaching.banks");
  const tRoot = useTranslations();
  const tLive = useTranslations("instructor.live");
  const bankName = useBankName();
  const router = useRouter();
  const banks = useBanks();
  const create = useCreateExam(),
    save = useSaveExam();
  const attempt = useAttemptKey(opened?.exam.id ?? "new-exam", "exam");
  const pictures = useExamPictureUpload();
  const showToast = useAppToast();
  const [bankId, setBankId] = useState(opened?.exam.bankId ?? defaultBankId ?? "");
  // A second click can land before the button re-renders as busy.
  const isSending = useRef(false);
  const open = banks.data?.filter((bank) => !bank.archived || bank.id === opened?.exam.bankId) ?? [];
  const subject = info.subject.trim();
  const blocked = mapExamToBank(draft.questions, subject || "-").issues;
  const examTitle = title.trim();
  const failure = create.error ?? save.error;
  const selected = bankId || (open.find((bank) => bank.isDefault)?.id ?? "");

  const items = opened?.exam.sections.flatMap((section) => section.items) ?? [];
  const outdated = items.filter((item) => (item.currentRevision ?? 0) > (item.question.revision ?? 0));
  const reads = useQueries({
    queries: outdated.map((item) => ({
      queryKey: questionBankKeys.question(item.question.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => questionBankApi.question(item.question.id, signal),
    })),
  });
  const newer = new Map(reads.flatMap((read) => (read.data ? [[read.data.id, read.data] as const] : [])));
  const request = toExamRequest(
    draft,
    {
      bankId: selected || undefined,
      title: examTitle,
      description: opened?.exam.description,
      subject,
      rubricLabel: opened?.exam.essayRubricLabel ?? t("summary.essayRubric"),
    },
    {
      editable: [...items.map((item) => item.question), ...picked],
      others: [...items.map((item) => item.question), ...bankViews],
      newer,
    },
    extras,
  );
  const editedIds = new Set(
    request.sections.flatMap((section) =>
      section.items.flatMap((item) => (item.question ? [item.questionRevisionId] : [])),
    ),
  );
  const pictureCount = examImageIds(JSON.stringify(request)).length;
  // Edits that will replace a version saved in the bank after this exam was.
  const replaced = [...newer.values()].filter((view) => editedIds.has(view.revisionId));

  async function submit() {
    if (isSending.current) return;
    isSending.current = true;
    const release = () => {
      isSending.current = false;
    };
    let ready: typeof request;
    try {
      ready = await pictures.prepare(request);
    } catch (error) {
      release();
      showToast({ body: pictureFailure(error), tone: TOAST_TONES.ERROR });
      return;
    }
    const done = (exam: ExamView) => {
      void pictures.settle(opened?.exam.id ?? EXAM_DRAFT_SCOPES.NEW);
      router.push(STUDIO_ROUTES.studioExam(exam.id));
    };
    if (opened) {
      save.mutate(
        { id: opened.exam.id, revision: opened.exam.revision ?? 1, exam: ready },
        { onSuccess: done, onError: release },
      );
      return;
    }
    create.mutate(
      { exam: ready, key: attempt.current() },
      {
        onSuccess: (exam) => {
          attempt.settle(true);
          done(exam);
        },
        onError: (error) => {
          release();
          attempt.settle(!isOutcomeUnknown(error));
        },
      },
    );
  }

  const pictureFailure = (error: unknown) => {
    if (!(error instanceof PictureUploadError)) return tRoot("errors.generic");
    if (error.failure === PICTURE_UPLOAD_FAILURES.API)
      return getApiErrorMessage(error.cause, tRoot, {
        codeMessages: MEDIA_ERROR_MESSAGES,
        validationMessages: MEDIA_ERROR_MESSAGES,
        fallback: "examBuilder.image.errors.upload",
      });
    return t(`image.errors.${error.failure}`, { count: MEDIA_LIMITS.MAX_PER_EXAM });
  };

  return (
    <Dialog isOpen width={DIALOG_WIDTH} onOpenChange={(next) => !next && onClose()}>
      <DialogHeader title={t("summary.title")} subtitle={title} onOpenChange={() => onClose()} />
      <div className="flex flex-col gap-5 p-5">
        <ExamSummaryOverview
          draft={draft}
          blocked={blocked}
          onReveal={onReveal}
          extraCount={extras.length}
          extraPoints={extras.reduce((sum, extra) => sum + extra.points, 0)}
        />
        {extras.length ? (
          <ExtraQuestionsEditor
            extras={extras}
            questionCount={draft.questions.length}
            onChange={onExtrasChange}
          />
        ) : null}
        <Selector
          label={t("summary.bank.label")}
          value={selected}
          options={[
            ...(open.some((bank) => bank.isDefault) ? [] : [{ value: "", label: tBank("defaultName") }]),
            ...open.map((bank) => ({ value: bank.id, label: bankName(bank) })),
          ]}
          onChange={setBankId}
        />
        {replaced.length ? (
          <div className="rounded-control bg-warning-subtle p-3 text-sm text-fg">
            <p>{tLive("replacesNewer")}</p>
            <ul className="mt-1 list-disc pl-5 wrap-anywhere">
              {replaced.map((view) => (
                <li key={view.id}>{view.prompt}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {opened && failure instanceof ApiError && failure.status === HTTP_STATUS.PRECONDITION_FAILED ? (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-control bg-danger-subtle p-3">
            <p className="text-sm text-danger">{tLive("conflictKeep")}</p>
            <Button
              size="sm"
              variant="secondary"
              label={tLive("openLatest")}
              href={STUDIO_ROUTES.studioExam(opened.exam.id)}
              target="_blank"
            />
          </div>
        ) : failure ? (
          <p role="alert" className="text-sm text-danger">
            {getApiErrorMessage(failure, tRoot, {
              codeMessages: { ...QUESTION_BANK_ERROR_MESSAGES, ...MEDIA_ERROR_MESSAGES },
              validationMessages: MEDIA_ERROR_MESSAGES,
            })}
          </p>
        ) : null}
        {pictureCount ? (
          <p
            className={
              pictureCount > MEDIA_LIMITS.MAX_PER_EXAM ? "text-sm text-danger" : "text-sm text-fg-muted"
            }
          >
            {t("image.saveHint", { count: pictureCount, max: MEDIA_LIMITS.MAX_PER_EXAM })}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" label={t("summary.back")} onClick={onClose} />
          <Button
            variant="primary"
            label={
              pictures.progress
                ? t("image.uploading", { done: pictures.progress.done + 1, total: pictures.progress.total })
                : t("summary.save")
            }
            isLoading={Boolean(pictures.progress) || create.isPending || save.isPending}
            isDisabled={
              !examTitle ||
              (!draft.questions.length && !extras.length) ||
              reads.some((read) => !read.data) ||
              draft.issues.length > 0 ||
              blocked.length > 0
            }
            onClick={() => void submit()}
          />
        </div>
      </div>
    </Dialog>
  );
}
