"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AlertDialog } from "@astryxdesign/core/AlertDialog";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useReviewProgress } from "@/entities/learning/review/review.queries";
import {
  PRACTICE_RUN_ID_PREFIX,
  SELF_STUDY_ERRORS,
  SELF_STUDY_ERROR_MESSAGES,
} from "@/entities/learning/selfStudy/selfStudy.constants";
import {
  toPracticeSetBody,
  toRunOutcomes,
  toSelfStudyProgress,
} from "@/entities/learning/selfStudy/selfStudy.mappers";
import {
  useCreatePracticeSet,
  useDeletePracticeSet,
  usePracticeProgress,
  usePracticeSet,
  useRecordPracticeRun,
  useUpdatePracticeSet,
} from "@/entities/learning/selfStudy/selfStudy.queries";
import type { PracticeSetView } from "@/entities/learning/selfStudy/selfStudy.types";
import { EXAM_GAMES, type ExamGame } from "@/features/learning/shared/examText/examBuilder.constants";
import {
  ExamTextWorkspace,
  type ExamPractice,
  type ExamWorkspaceHandle,
} from "@/features/learning/shared/examText/ExamTextWorkspace";
import { useExamText } from "@/features/learning/shared/examText/useExamText";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage, useApiErrorHandler } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { randomId } from "@/shared/lib/id";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ArrowLeft, Save, Trash2 } from "@/ui/icons/lucide";
import { PracticeBanner } from "./PracticeBanner";
import { QuestionMap } from "./QuestionMap";

/** Racing and spaced review; a student alone has no class to host a live round for. */
const SELF_STUDY_GAMES: readonly ExamGame[] = [EXAM_GAMES.TIME_ATTACK, EXAM_GAMES.SPACED];
const CREATE_ATTEMPT = "practice-set:create";

/** A student's own set: written in the same editor teachers use, practised alone, seen by nobody else. */
export function PracticeEditor({ setId }: { setId?: string }) {
  return setId ? <SavedPractice setId={setId} /> : <PracticeWorkspace />;
}

function SavedPractice({ setId }: { setId: string }) {
  const t = useTranslations("selfStudy"),
    tRoot = useTranslations(),
    tCommon = useTranslations("common.actions");
  const set = usePracticeSet(setId);
  // Raised by "reload", which starts the editor again from the version just read.
  const [reloads, setReloads] = useState(0);

  if (set.data)
    return (
      <PracticeWorkspace
        key={`${set.data.id}:${reloads}`}
        set={set.data}
        onReload={async () => {
          await set.refetch();
          setReloads((count) => count + 1);
        }}
      />
    );
  if (set.isPending)
    return (
      <div className="flex flex-1 flex-col p-6">
        <Skeleton className="h-96 w-full rounded-card" aria-label={t("loading")} />
      </div>
    );
  const isMissing = set.error instanceof ApiError && set.error.status === HTTP_STATUS.NOT_FOUND;
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      {isMissing ? (
        <EmptyState
          title={t("editor.notFound")}
          description={t("editor.notFoundNote")}
          actions={
            <Button
              variant="secondary"
              label={t("editor.backToList")}
              icon={<Icon icon={ArrowLeft} size="sm" />}
              href={LEARNING_ROUTES.practice}
            />
          }
        />
      ) : (
        <ErrorState
          title={t("loadFailed")}
          description={getApiErrorMessage(set.error, tRoot, { codeMessages: SELF_STUDY_ERROR_MESSAGES })}
          retryLabel={tCommon("retry")}
          onRetry={() => void set.refetch()}
        />
      )}
    </div>
  );
}

function PracticeWorkspace({ set, onReload }: { set?: PracticeSetView; onReload?: () => Promise<void> }) {
  const t = useTranslations("selfStudy"),
    tRoot = useTranslations(),
    tCommon = useTranslations("common.actions");
  const toast = useAppToast();
  const showError = useApiErrorHandler();
  const router = useRouter();
  const exam = useExamText(set);
  const workspace = useRef<ExamWorkspaceHandle>(null);
  const [isDeleting, setDeleting] = useState(false);
  const [isStale, setStale] = useState(false);
  const create = useCreatePracticeSet();
  const update = useUpdatePracticeSet();
  const remove = useDeletePracticeSet();
  const saved = usePracticeProgress(set?.id ?? "");
  const streak = useReviewProgress();
  const run = useRecordPracticeRun((error) =>
    showError(error, { codeMessages: SELF_STUDY_ERROR_MESSAGES, fallback: "selfStudy.editor.runFailed" }),
  );
  // The same text saved again after no answer is the same attempt, so it still makes one set.
  const attempt = useAttemptKey(`${CREATE_ATTEMPT}:${exam.title}\n${exam.text}`);
  const isDirty = set ? exam.text !== set.text || exam.title !== set.title : exam.draft.questions.length > 0;

  const saveFailed = (error: unknown) =>
    showError(error, { codeMessages: SELF_STUDY_ERROR_MESSAGES, fallback: "selfStudy.editor.saveFailed" });

  function save() {
    const body = toPracticeSetBody(
      exam.title.trim() || t("editor.titlePlaceholder"),
      set?.subject ?? "",
      exam.text,
    );
    if (set)
      update.mutate(
        { id: set.id, body, version: set.version },
        {
          onSuccess: (view) => {
            exam.setTitle(view.title);
            toast({ body: t("editor.saved") });
          },
          onError: (error) =>
            ApiError.is(error, SELF_STUDY_ERRORS.VERSION_MISMATCH) ? setStale(true) : saveFailed(error),
        },
      );
    else
      create.mutate(
        { body, idempotencyKey: attempt.current() },
        {
          onSuccess: (view) => {
            attempt.settle(true);
            toast({ body: t("editor.created") });
            router.replace(LEARNING_ROUTES.practiceSet(view.id));
          },
          onError: (error) => {
            attempt.settle(!isOutcomeUnknown(error));
            saveFailed(error);
          },
        },
      );
  }

  function confirmDelete() {
    if (!set) return;
    remove.mutate(set.id, {
      onSuccess: () => {
        toast({ body: t("editor.deleted") });
        router.replace(LEARNING_ROUTES.practice);
      },
      onError: saveFailed,
    });
  }

  function record({ score, outcomes }: ExamPractice) {
    // Practice before the first save has nowhere to be kept; the panel says so.
    if (!set) return;
    const known = toRunOutcomes(outcomes, exam.draft.questions, set);
    if (score === null && !known.length) return;
    run.mutate({
      id: set.id,
      body: {
        clientRunId: randomId(PRACTICE_RUN_ID_PREFIX),
        score: score ?? undefined,
        outcomes: known,
        practisedAt: new Date().toISOString(),
      },
    });
  }

  const progress = toSelfStudyProgress(saved.data, exam.draft.questions, set);
  // A new set has no practice to read; a saved one waits for it, so zeros are never shown as progress.
  const isAwaited = Boolean(set) && saved.isPending;
  const hasFailed = Boolean(set) && saved.isError && !saved.data;

  return (
    <ExamTextWorkspace
      exam={exam}
      handleRef={workspace}
      backHref={LEARNING_ROUTES.practice}
      backLabel={t("editor.back")}
      trailName={set?.title ?? t("editor.trailNew")}
      titlePlaceholder={t("editor.titlePlaceholder")}
      games={SELF_STUDY_GAMES}
      hasRewards={false}
      hasPoints={false}
      bestScore={progress.best ?? set?.bestScore}
      onPractice={record}
      gamesLead={
        isAwaited ? (
          <Skeleton className="h-64 w-full rounded-card" aria-label={t("loading")} />
        ) : hasFailed ? (
          <ErrorState
            title={t("loadFailed")}
            description={getApiErrorMessage(saved.error, tRoot, { codeMessages: SELF_STUDY_ERROR_MESSAGES })}
            retryLabel={tCommon("retry")}
            onRetry={() => void saved.refetch()}
          />
        ) : (
          <PracticeBanner progress={progress} streak={streak.data?.streak ?? null} isSaved={Boolean(set)} />
        )
      }
      gamesAside={
        isAwaited || hasFailed ? null : (
          <QuestionMap progress={progress} onPractise={(chosen) => workspace.current?.practise(chosen)} />
        )
      }
      actions={
        <>
          {set ? (
            <Button
              variant="ghost"
              size="sm"
              label={t("editor.delete")}
              icon={<Icon icon={Trash2} size="sm" />}
              isDisabled={remove.isPending}
              onClick={() => setDeleting(true)}
            />
          ) : null}
          <Button
            variant="primary"
            size="sm"
            label={t("editor.save")}
            icon={<Icon icon={Save} size="sm" />}
            isDisabled={!isDirty || !exam.draft.questions.length}
            isLoading={create.isPending || update.isPending}
            onClick={save}
          />
        </>
      }
    >
      <AlertDialog
        isOpen={isDeleting}
        onOpenChange={setDeleting}
        title={t("editor.deleteTitle")}
        description={t("editor.deleteNote")}
        actionLabel={t("editor.deleteConfirm")}
        cancelLabel={t("editor.cancel")}
        onAction={confirmDelete}
      />
      <AlertDialog
        isOpen={isStale}
        onOpenChange={setStale}
        title={t("editor.staleTitle")}
        description={t("editor.staleNote")}
        actionLabel={t("editor.reload")}
        cancelLabel={t("editor.cancel")}
        onAction={() => {
          setStale(false);
          void onReload?.();
        }}
      />
    </ExamTextWorkspace>
  );
}
