"use client";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  ATTEMPT_STATES as S,
  RUNTIME_ACTIONS as A,
  SUBMIT_KINDS,
} from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { LearnerDelivery } from "@/entities/learning/assessment/assessmentRuntime.selectors";
import type { SubmitKind } from "@/entities/learning/assessment/assessmentRuntime.types";
import { useRouter } from "@/i18n/navigation";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { exitFullScreen } from "@/shared/lib/fullScreen";
import { TOAST_TONES } from "@/ui/feedback/ToastCard";
import { useAssessmentRuntime } from "./AssessmentRuntimeContext";
import { ExamPaperView, LEAVE_TOAST_ID, SAVE_TONES } from "./ExamPaperView";
import { useAttemptWork, type ActiveAttempt } from "./useAttemptWork";
import { useExamClock } from "./useExamClock";
import { attemptClockNow } from "./attemptClock";
import { useExamFocusRecord } from "./useExamFocusRecord";

/**
 * The exam page on the sample runtime. It serves a class round and a link round alike; `backHref`
 * is the summary page it returns to once the paper is handed in.
 */
export function ExamTakingPage({ roundId, backHref }: { roundId: string; backHref: string }) {
  const runtime = useAssessmentRuntime(),
    t = useTranslations("learnerRounds.exam"),
    delivery = runtime.deliveries.find((item) => item.id === roundId),
    attempt = delivery?.history.find((item) => item.state === S.ACTIVE && item.questions && item.responses);
  if (!delivery)
    return (
      <div className="p-6">
        <EmptyState
          title={t("notFoundTitle")}
          description={t("notFoundNote")}
          actions={<Button variant="secondary" label={t("backToSummary")} href={backHref} />}
        />
      </div>
    );
  // Nothing open to answer (handed in, expired, or opened by hand): the summary is where it ends.
  if (!attempt) return <ReturnToSummary backHref={backHref} />;
  return (
    <ExamPaper
      key={`${attempt.id}:${runtime.generation}`}
      delivery={delivery}
      attempt={attempt}
      backHref={backHref}
    />
  );
}

function ReturnToSummary({ backHref }: { backHref: string }) {
  const router = useRouter(),
    t = useTranslations("learnerRounds.exam");
  useEffect(() => {
    router.replace(backHref);
  }, [router, backHref]);
  return (
    <p role="status" className="p-6 text-sm text-fg-muted">
      {t("returning")}
    </p>
  );
}

function ExamPaper({
  delivery,
  attempt,
  backHref,
}: {
  delivery: LearnerDelivery;
  attempt: ActiveAttempt;
  backHref: string;
}) {
  const runtime = useAssessmentRuntime(),
    tPaper = useTranslations("learnerRounds.paper"),
    tRuntime = useTranslations("importFirst.runtime"),
    router = useRouter(),
    showToast = useAppToast(),
    work = useAttemptWork(delivery, attempt);
  // The store answers the count a render later, so the warning counts the leaves it has just recorded.
  const leaves = useRef(attempt.leaveCount);
  const handingIn = useRef(false);

  async function handIn(kind: SubmitKind) {
    if (handingIn.current) return;
    handingIn.current = true;
    const ok = await work.apply(A.SUBMIT, kind);
    if (!ok) {
      handingIn.current = false;
      return;
    }
    exitFullScreen();
    router.replace(backHref);
  }

  useExamFocusRecord({
    enabled: true,
    watchFullScreen: delivery.requireFullScreen,
    onLeave: async (event) => {
      const result = await runtime.run(
        { kind: A.RECORD_LEAVE, sessionId: delivery.id, attemptId: attempt.id, event },
        runtime.generation,
      );
      if (!result.ok) return;
      leaves.current += 1;
      const limit = delivery.autoSubmitAfterLeaves;
      if (limit !== null && leaves.current >= limit) {
        await handIn(SUBMIT_KINDS.LEAVE_LIMIT);
        return;
      }
      showToast({
        tone: TOAST_TONES.INFO,
        body: tPaper("leftWarning", { count: leaves.current }),
        // The newest count replaces the last warning instead of stacking over the paper.
        uniqueID: LEAVE_TOAST_ID,
      });
    },
  });
  // Read once: the countdown then runs on real time from this instant of the attempt clock.
  const [clockNow] = useState(() => attemptClockNow(attempt.id, delivery.now));
  const remaining = useExamClock({
    now: clockNow,
    expiresAt: attempt.expiresAt ?? undefined,
    onTimeUp: () => void handIn(SUBMIT_KINDS.TIME_UP),
  });

  return (
    <ExamPaperView
      title={delivery.name}
      subtitle={delivery.title}
      questions={attempt.questions ?? []}
      remaining={delivery.durationMinutes ? remaining : null}
      leaveCount={attempt.leaveCount}
      requireFullScreen={delivery.requireFullScreen}
      flagScope={attempt.id}
      onHandIn={() => void handIn(SUBMIT_KINDS.MANUAL)}
      work={{
        responses: work.responses,
        answered: work.answered,
        answeredIds: work.answeredIds,
        busy: work.busy,
        status: work.error
          ? { text: tRuntime(work.error), tone: SAVE_TONES.ERROR, isFailing: true }
          : work.unsaved
            ? { text: tRuntime("unsaved"), tone: SAVE_TONES.MUTED }
            : work.saved
              ? { text: tRuntime("saved"), tone: SAVE_TONES.SUCCESS }
              : { text: tRuntime("saveNote"), tone: SAVE_TONES.MUTED },
        change: work.change,
        save: () => void work.apply(A.SAVE),
      }}
    />
  );
}
