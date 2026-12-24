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
} from "@/entities/examAttempts/examAttempts.constants";
import { toPaperQuestions } from "@/entities/examAttempts/examAttempts.paper";
import { useMyAttempt, useRefreshAttempt } from "@/entities/examAttempts/examAttempts.queries";
import type { AttemptView, LeaveState } from "@/entities/examAttempts/examAttempts.types";
import { useMyAssignment } from "@/entities/examRounds/examRounds.queries";
import {
  ExamPaperView,
  LEAVE_TOAST_ID,
  SAVE_TONES,
} from "@/features/learning/shared/assessment/ExamPaperView";
import { useExamClock } from "@/features/learning/shared/assessment/useExamClock";
import { useExamFocusRecord } from "@/features/learning/shared/assessment/useExamFocusRecord";
import { useRouter } from "@/i18n/navigation";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { HTTP_STATUS } from "@/shared/constants/http";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { exitFullScreen } from "@/shared/lib/fullScreen";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { PAPER_CLOSED, SAVE_PHASES, useLiveAttemptWork } from "./useLiveAttemptWork";
import { useLeaveQueue } from "./useLeaveQueue";

/**
 * The exam page on the server. It opens the attempt the start named (or, after a reload without
 * it, the running one of the round) and answers on it until it is handed in, by the student, the
 * clock, the leave limit or the teacher; then it goes to the receipt.
 */
export function LiveAssignmentTake({ roundId, attemptId }: { roundId: string; attemptId?: string }) {
  const t = useTranslations("examRounds.attempt"),
    tRoot = useTranslations();
  const assignment = useMyAssignment(roundId);
  const id = attemptId ?? assignment.data?.item.runningAttemptId;
  const attempt = useMyAttempt(id, { watch: true });
  const detailHref = LEARNING_ROUTES.assignment(roundId);

  if (!id && assignment.data) return <GoTo href={detailHref} note={t("returning")} />;
  const failure = attempt.error ?? (id ? null : assignment.error);
  if (failure) {
    const isMissing = ApiError.is(failure) && failure.status === HTTP_STATUS.NOT_FOUND;
    return (
      <div className="mx-auto w-full max-w-xl p-6">
        {isMissing ? (
          <EmptyState
            title={t("notFoundTitle")}
            description={t("notFoundNote")}
            actions={<Button variant="secondary" label={t("backToAssignment")} href={detailHref} />}
          />
        ) : (
          <ErrorState
            title={t("loadFailed")}
            description={getApiErrorMessage(failure, tRoot, { codeMessages: ATTEMPT_ERROR_MESSAGES })}
            retryLabel={t("retry")}
            onRetry={() => void (id ? attempt.refetch() : assignment.refetch())}
          />
        )}
      </div>
    );
  }
  // The paper copies its answers and clock once, so it must not start from a copy kept in the cache.
  if (!attempt.data || !attempt.isFetchedAfterMount)
    return (
      <div
        role="status"
        aria-label={t("loading")}
        className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-6"
      >
        <Skeleton height={64} />
        <Skeleton height={240} />
        <Skeleton height={240} />
      </div>
    );
  if (attempt.data.state === ATTEMPT_STATES.HANDED_IN)
    return (
      <GoTo
        href={LEARNING_ROUTES.assignmentReceipt(roundId, attempt.data.id)}
        note={t("handedInReturning")}
      />
    );
  // A paper with no question has nothing to answer, but can still be handed in.
  return (
    <LivePaper
      key={attempt.data.id}
      view={attempt.data}
      title={assignment.data?.item.name ?? t("paperTitle")}
      subtitle={assignment.data?.item.title}
      roundId={roundId}
    />
  );
}

/** Leaves the exam page for another one: out of full screen first, which only the paper wanted. */
function GoTo({ href, note }: { href: string; note: string }) {
  const router = useRouter();
  useEffect(() => {
    exitFullScreen();
    router.replace(href);
  }, [router, href]);
  return (
    <p role="status" className="p-6 text-sm text-fg-muted">
      {note}
    </p>
  );
}

function LivePaper({
  view,
  title,
  subtitle,
  roundId,
}: {
  view: AttemptView;
  title: string;
  subtitle: string | undefined;
  roundId: string;
}) {
  const t = useTranslations("examRounds.attempt"),
    tRoot = useTranslations(),
    router = useRouter(),
    showToast = useAppToast(),
    refresh = useRefreshAttempt();
  const [questions] = useState(() => toPaperQuestions(view));
  const work = useLiveAttemptWork(view, () => void refresh(view.id));
  const handingIn = useRef(false);

  function finish() {
    exitFullScreen();
    router.replace(LEARNING_ROUTES.assignmentReceipt(roundId, view.id));
  }
  async function handIn({ byClock = false }: { byClock?: boolean } = {}) {
    if (handingIn.current) return;
    handingIn.current = true;
    const result = await work.handIn();
    handingIn.current = false;
    if (result === PAPER_CLOSED) return; // the paper is read again and shows the receipt
    if (result) finish();
    // At the deadline the page keeps asking: the server hands the paper in even if this did not arrive.
    else if (!byClock) showToast({ tone: TOAST_TONES.ERROR, body: t("handInFailed") });
  }

  const addLeave = useLeaveQueue(view.id, (state: LeaveState) => {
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
  });
  useExamFocusRecord({ enabled: true, watchFullScreen: Boolean(view.requireFullScreen), onLeave: addLeave });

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
    if (!timeUp) return;
    const id = setInterval(() => askAgain(), CLOCK_HAND_IN_POLL_MS);
    return () => clearInterval(id);
  }, [timeUp]);

  const notes = new Map([...work.replacedIds].map((id) => [id, t("replacedNote")] as const));
  const status = timeUp
    ? { text: t("timeUp"), tone: SAVE_TONES.MUTED }
    : work.phase === SAVE_PHASES.FAILED
      ? {
          text: getApiErrorMessage(work.error, tRoot, { codeMessages: ATTEMPT_ERROR_MESSAGES }),
          tone: SAVE_TONES.ERROR,
        }
      : work.phase === SAVE_PHASES.RETRYING
        ? { text: t("saveRetrying"), tone: SAVE_TONES.ERROR }
        : work.unsaved
          ? { text: t("saving"), tone: SAVE_TONES.MUTED }
          : work.phase === SAVE_PHASES.SAVED
            ? { text: t("saved"), tone: SAVE_TONES.SUCCESS }
            : { text: t("saveNote"), tone: SAVE_TONES.MUTED };

  return (
    <ExamPaperView
      title={title}
      subtitle={subtitle}
      questions={questions}
      remaining={remaining}
      leaveCount={view.leaveCount ?? 0}
      requireFullScreen={Boolean(view.requireFullScreen)}
      notice={timeUp ? t("timeUp") : undefined}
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
