"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { deviceConflictOf } from "@/entities/examAttempts/examAttempts.conflict";
import { ATTEMPT_ERROR_MESSAGES, ATTEMPT_STATES } from "@/entities/examAttempts/examAttempts.constants";
import { useStartAttempt } from "@/entities/examAttempts/examAttempts.queries";
import { ASSIGNMENT_STATUS } from "@/entities/examRounds/examRounds.constants";
import type { ExamAssignment } from "@/entities/examRounds/examRounds.types";
import { AttemptRules } from "@/features/learning/shared/attempt/AttemptRules";
import { DeviceConflictNotice } from "@/features/learning/shared/attempt/DeviceConflictNotice";
import { LastHandIn } from "@/features/learning/shared/attempt/LastHandIn";
import { useStartConflict } from "@/features/learning/shared/attempt/useStartConflict";
import { useReturnLink } from "@/features/learning/hooks/useReturnLink";
import { useRouter } from "@/i18n/navigation";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { exitFullScreen, requestFullScreen } from "@/shared/lib/fullScreen";
import { Play } from "@/ui/icons/lucide";

/**
 * What the student can do with the paper now: start it (after the rules, the first time), go
 * back to the running attempt, or read when and how it was handed in and open its result.
 */
export function AttemptPanel({ detail }: { detail: ExamAssignment }) {
  const t = useTranslations("examRounds.attempt"),
    linkBack = useReturnLink();
  const { item } = detail;
  const used = item.attemptsUsed ?? 0;
  const running = item.runningAttemptId;
  const handedIn = !running && used > 0;
  if (!running && !item.canStart && !handedIn && item.status !== ASSIGNMENT_STATUS.MISSED) return null;
  return (
    <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5">
      {running ? (
        <p className="text-sm">
          {t(detail.durationMinutes || item.closesAt ? "runningNoteTimed" : "runningNote")}
        </p>
      ) : item.canStart && used === 0 ? (
        <AttemptRules rules={{ ...detail, closesAt: item.closesAt }} />
      ) : null}
      {handedIn ? <LastHandIn item={item} resultHref={(id) => linkBack(LEARNING_ROUTES.result(id))} /> : null}
      {running || item.canStart ? (
        <StartButton detail={detail} label={t(running ? "continue" : used ? "startAgain" : "start")}>
          {detail.maxAttempts ? (
            <span className="text-sm text-fg-muted">
              {t("attemptsUsed", { used, max: detail.maxAttempts })}
            </span>
          ) : null}
        </StartButton>
      ) : item.status === ASSIGNMENT_STATUS.MISSED && !handedIn ? (
        <p className="text-sm text-fg-muted">{t("missedNote")}</p>
      ) : null}
    </section>
  );
}

function StartButton({
  detail,
  label,
  children,
}: {
  detail: ExamAssignment;
  label: string;
  children: ReactNode;
}) {
  const start = useStartAttempt(),
    router = useRouter(),
    roundId = detail.item.id,
    key = useAttemptKey(`${roundId}:start`, "start");
  const feedback = useMutationFeedback({ error: { codeMessages: ATTEMPT_ERROR_MESSAGES } });
  function onStart() {
    // Browsers allow full screen only inside the click, so it is asked before the request.
    if (detail.requireFullScreen) requestFullScreen();
    start.mutate(
      { roundId, key: key.current() },
      {
        onSuccess: (view) => {
          key.settle(true);
          router.push(
            view.state === ATTEMPT_STATES.HANDED_IN
              ? LEARNING_ROUTES.assignmentReceipt(roundId, view.id)
              : LEARNING_ROUTES.assignmentTake(roundId, view.id),
          );
        },
        onError: (cause) => {
          key.settle(!isOutcomeUnknown(cause));
          exitFullScreen();
          // A device conflict stays on the page: it says what to do next.
          if (!deviceConflictOf(cause)) feedback.onError(cause);
        },
      },
    );
  }
  const { conflict, startRef, retryRef } = useStartConflict(start.error, start.isPending);
  return (
    <>
      {conflict ? (
        <DeviceConflictNotice
          code={conflict}
          onRetry={onStart}
          isRetrying={start.isPending}
          retryRef={retryRef}
        />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        {conflict ? null : (
          <Button
            ref={startRef}
            variant="primary"
            icon={<Icon icon={Play} />}
            label={label}
            isLoading={start.isPending}
            onClick={onStart}
          />
        )}
        {children}
      </div>
    </>
  );
}
