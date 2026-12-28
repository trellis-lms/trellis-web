"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import {
  ATTEMPT_ERROR_MESSAGES,
  ATTEMPT_STATES,
  CLOCK_HAND_IN_POLL_MS,
  type DeviceConflictCode,
} from "@/entities/examAttempts/examAttempts.constants";
import { deviceConflictOf } from "@/entities/examAttempts/examAttempts.conflict";
import { useAttemptTaker } from "@/entities/examAttempts/attemptTaker.context";
import { toPaperQuestions } from "@/entities/examAttempts/examAttempts.paper";
import { useMyAttempt, useRefreshAttempt } from "@/entities/examAttempts/examAttempts.queries";
import type { AttemptView, LeaveState } from "@/entities/examAttempts/examAttempts.types";
import {
  ExamPaperView,
  LEAVE_TOAST_ID,
  SAVE_TONES,
} from "@/features/learning/shared/assessment/ExamPaperView";
import { useExamClock } from "@/features/learning/shared/assessment/useExamClock";
import { useExamFocusRecord } from "@/features/learning/shared/assessment/useExamFocusRecord";
import { useRouter } from "@/i18n/navigation";
import { isFeatureDisabled, isMissingResource } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { exitFullScreen } from "@/shared/lib/fullScreen";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { DeviceConflictNotice } from "./DeviceConflictNotice";
import { GoTo } from "./GoTo";
import { PAPER_CLOSED, SAVE_PHASES, useLiveAttemptWork } from "./useLiveAttemptWork";
import { useLeaveQueue } from "./useLeaveQueue";

/**
 * One attempt on the exam page: answered until it is handed in, by the taker, the clock, the leave
 * limit or the teacher; then the page goes to `receiptHref`.
 */
export function AttemptPaper({
  attemptId,
  title,
  subtitle,
  backHref,
  receiptHref,
}: {
  attemptId: string;
  title: string | undefined;
  subtitle?: string | undefined;
  backHref: string;
  receiptHref: string;
}) {
  const t = useTranslations("examRounds.attempt"),
    router = useRouter();
  const attempt = useMyAttempt(attemptId, { watch: true });
  const [mountedAt] = useState(() => Date.now());
  // The paper copies its answers and clock once, so it must not start from a copy kept in the cache.
  const isOpened = Boolean(attempt.data) && attempt.dataUpdatedAt >= mountedAt;
  // Once open, a failed re-read must not unmount the paper: it may hold answers not yet sent.
  const isLost = isMissingResource(attempt.error);
  if (attempt.error && (!isOpened || isLost))
    return (
      <AttemptLoadFailure error={attempt.error} backHref={backHref} onRetry={() => void attempt.refetch()} />
    );
  if (!attempt.data || !isOpened) return <PaperSkeleton />;
  if (attempt.data.state === ATTEMPT_STATES.HANDED_IN)
    return <GoTo href={receiptHref} note={t("handedInReturning")} />;
  // A paper with no question has nothing to answer, but can still be handed in.
  return (
    <Paper
      key={attempt.data.id}
      view={attempt.data}
      title={title ?? t("paperTitle")}
      subtitle={subtitle}
      onDone={() => router.replace(receiptHref)}
      backHref={backHref}
      readConflict={deviceConflictOf(attempt.error)}
      isReadOff={isFeatureDisabled(attempt.error)}
      reread={async () => !(await attempt.refetch()).error}
      isRereading={attempt.isFetching}
    />
  );
}

export function PaperSkeleton() {
  const t = useTranslations("examRounds.attempt");
  return (
    <div role="status" aria-label={t("loading")} className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-6">
      <Skeleton height={64} />
      <Skeleton height={240} />
      <Skeleton height={240} />
    </div>
  );
}

/** The paper could not be opened: it is not this person's, or the request failed. */
export function AttemptLoadFailure({
  error,
  backHref,
  onRetry,
}: {
  error: unknown;
  backHref: string;
  onRetry: () => void;
}) {
  const t = useTranslations("examRounds.attempt"),
    tRoot = useTranslations();
  const { isGuest } = useAttemptTaker();
  const conflict = deviceConflictOf(error);
  const isMissing = isMissingResource(error);
  if (conflict)
    return (
      <div className="mx-auto w-full max-w-xl p-6">
        <DeviceConflictNotice code={conflict} isGuest={isGuest} onRetry={onRetry} backHref={backHref} />
      </div>
    );
  return (
    <div className="mx-auto w-full max-w-xl p-6">
      {isMissing ? (
        <EmptyState
          title={t("notFoundTitle")}
          description={t("notFoundNote")}
          actions={<Button variant="secondary" label={t("backToAssignment")} href={backHref} />}
        />
      ) : (
        <ErrorState
          title={t("loadFailed")}
          description={getApiErrorMessage(error, tRoot, { codeMessages: ATTEMPT_ERROR_MESSAGES })}
          retryLabel={t("retry")}
          onRetry={onRetry}
        />
      )}
    </div>
  );
}

function Paper({
  view,
  title,
  subtitle,
  onDone,
  backHref,
  readConflict,
  isReadOff,
  reread,
  isRereading,
}: {
  view: AttemptView;
  title: string;
  subtitle: string | undefined;
  onDone: () => void;
  backHref: string;
  /** The last re-read of the paper was refused for its device. */
  readConflict: DeviceConflictCode | undefined;
  /** The last re-read of the paper was refused because exams are switched off. */
  isReadOff: boolean;
  /** Reads the paper again; true when the server answered with it. */
  reread: () => Promise<boolean>;
  isRereading: boolean;
}) {
  const t = useTranslations("examRounds.attempt"),
    tRoot = useTranslations(),
    showToast = useAppToast(),
    refresh = useRefreshAttempt();
  const [questions] = useState(() => toPaperQuestions(view));
  const work = useLiveAttemptWork(view, () => void refresh(view.id));
  const { isGuest } = useAttemptTaker();
  const conflict = deviceConflictOf(work.error) ?? readConflict;
  async function retry() {
    if (await reread()) work.resume();
  }
  const handingIn = useRef(false);
  // Kept from the first refusal until a save gets through: each new try clears the error it came with.
  const isRefusedOff = isReadOff || isFeatureDisabled(work.error);
  const [isExamsOff, setExamsOff] = useState(isRefusedOff);
  if (isRefusedOff && !isExamsOff) setExamsOff(true);
  else if (!isRefusedOff && isExamsOff && work.phase === SAVE_PHASES.SAVED) setExamsOff(false);

  function finish() {
    exitFullScreen();
    onDone();
  }
  async function handIn({ byClock = false }: { byClock?: boolean } = {}) {
    if (handingIn.current) return;
    handingIn.current = true;
    const result = await work.handIn();
    handingIn.current = false;
    if (result === PAPER_CLOSED) return; // the paper is read again and shows the receipt
    if (result) finish();
    // At the deadline the page keeps asking: the server hands the paper in even if this did not arrive.
    // A device conflict has its own screen.
    else if (!byClock && !deviceConflictOf(work.lastError()))
      showToast({
        tone: TOAST_TONES.ERROR,
        body: isFeatureDisabled(work.lastError()) ? t("errors.examsOff") : t("handInFailed"),
      });
  }

  const onLeaveRecorded = (state: LeaveState) => {
    // A leave at the limit hands the paper in on the server; the page then shows the receipt.
    if (state.state === ATTEMPT_STATES.HANDED_IN) return;
    const count = state.leaveCount ?? 0;
    showToast({
      tone: TOAST_TONES.INFO,
      body: state.leaveLimit
        ? t("leftWarningLimit", { count, left: Math.max(0, state.leaveLimit - count) })
        : t("leftWarning", { count }),
      uniqueID: LEAVE_TOAST_ID,
    });
  };
  // A leave refused for its device: reading the paper again brings up the conflict.
  const addLeave = useLeaveQueue(view.id, onLeaveRecorded, () => void refresh(view.id));
  // The conflict screen is not the exam: no full screen to keep, and leaving it is not recorded.
  useEffect(() => {
    if (conflict) exitFullScreen();
  }, [conflict]);
  useExamFocusRecord({
    enabled: !conflict,
    watchFullScreen: Boolean(view.requireFullScreen),
    onLeave: addLeave,
  });

  // The server's deadline, counted from the server's clock at the moment the paper was read.
  const [clock] = useState(() => ({ now: view.serverNow, expiresAt: view.deadlineAt }));
  const [timeUp, setTimeUp] = useState(false);
  const remaining = useExamClock({
    now: clock.now,
    expiresAt: clock.expiresAt,
    onTimeUp: () => {
      setTimeUp(true);
      void handIn({ byClock: true });
    },
  });
  // If the hand-in at the deadline does not get through, the server hands the paper in after its
  // grace, on the next read; ask until it has.
  const askAgain = useEffectEvent(() => void refresh(view.id));
  useEffect(() => {
    // With exams off every read is refused; the slower watch of the running paper still asks.
    if (!timeUp || isExamsOff) return;
    const id = setInterval(() => askAgain(), CLOCK_HAND_IN_POLL_MS);
    return () => clearInterval(id);
  }, [timeUp, isExamsOff]);

  const notes = new Map([...work.replacedIds].map((id) => [id, t("replacedNote")] as const));
  const status = timeUp
    ? { text: t("timeUp"), tone: SAVE_TONES.MUTED }
    : work.phase === SAVE_PHASES.FAILED
      ? {
          text: isFeatureDisabled(work.error)
            ? t("errors.examsOff")
            : getApiErrorMessage(work.error, tRoot, { codeMessages: ATTEMPT_ERROR_MESSAGES }),
          tone: SAVE_TONES.ERROR,
          isFailing: true,
        }
      : work.phase === SAVE_PHASES.RETRYING
        ? { text: t("saveRetrying"), tone: SAVE_TONES.ERROR, isFailing: true }
        : work.unsaved
          ? { text: t("saving"), tone: SAVE_TONES.MUTED }
          : work.phase === SAVE_PHASES.SAVED
            ? { text: t("saved"), tone: SAVE_TONES.SUCCESS }
            : { text: t("saveNote"), tone: SAVE_TONES.MUTED };

  if (conflict)
    return (
      <div className="mx-auto w-full max-w-xl p-6">
        <DeviceConflictNotice
          code={conflict}
          isGuest={isGuest}
          hasUnsaved={work.unsaved}
          onRetry={() => void retry()}
          isRetrying={isRereading}
          backHref={backHref}
        />
      </div>
    );
  return (
    <ExamPaperView
      title={title}
      subtitle={subtitle}
      questions={questions}
      remaining={remaining}
      leaveCount={view.leaveCount ?? 0}
      requireFullScreen={Boolean(view.requireFullScreen)}
      notice={isExamsOff ? t("examsOff") : timeUp ? t("timeUp") : undefined}
      flagScope={view.id}
      onHandIn={() => void handIn()}
      work={{
        responses: work.responses,
        answered: work.answered,
        answeredIds: work.answeredIds,
        busy: work.busy || timeUp,
        status,
        notes,
        change: work.change,
        save: work.save,
      }}
    />
  );
}
