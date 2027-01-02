"use client";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { EXAM_LINK_ERROR_MESSAGES, EXAM_LINK_STATES } from "@/entities/examLinks/examLinks.constants";
import type { ExamLink } from "@/entities/examLinks/examLinks.types";
import { AttemptRules } from "@/features/learning/shared/attempt/AttemptRules";
import { DeviceConflictNotice } from "@/features/learning/shared/attempt/DeviceConflictNotice";
import { LastHandIn } from "@/features/learning/shared/attempt/LastHandIn";
import { useStartConflict } from "@/features/learning/shared/attempt/useStartConflict";
import { getApiErrorMessage } from "@/shared/api/errors";
import { requestFullScreen } from "@/shared/lib/fullScreen";
import { Play } from "@/ui/icons/lucide";

const HEADING_ID = "link-your-work";

/**
 * What a person may do with the paper behind a link: go back to the running attempt, start, or read
 * how the last one was handed in. The same for a signed-in person and a guest; `children` is what
 * each is asked or told before starting.
 */
export function LinkAttempts({
  link,
  isStarting,
  error,
  onStart,
  onResume,
  resultHref,
  isGuest = false,
  children,
}: {
  link: ExamLink;
  isStarting: boolean;
  error: unknown;
  onStart: () => void;
  onResume: () => void;
  resultHref?: (attemptId: string) => string;
  isGuest?: boolean;
  children?: ReactNode;
}) {
  const t = useTranslations("examRounds.attempt"),
    tLink = useTranslations("examLink"),
    tStudent = useTranslations("examRounds.student"),
    tRoot = useTranslations();
  const { assignment } = link;
  const used = assignment?.attemptsUsed ?? 0;
  const isRunning = Boolean(assignment?.runningAttemptId);
  const canStart = assignment ? Boolean(assignment.canStart) : link.state === EXAM_LINK_STATES.OPEN;
  const isUsedUp =
    !isRunning && link.maxAttempts !== undefined && used >= link.maxAttempts && !assignment?.restricted;
  const canAct = isRunning || canStart;
  const { conflict, startRef, retryRef } = useStartConflict(error, isStarting);
  if (!canAct && !used && !assignment?.restricted) return null;

  // Browsers allow full screen only inside the click, so it is asked before anything waits.
  const act = () => {
    if (link.requireFullScreen) requestFullScreen();
    if (isRunning) onResume();
    else onStart();
  };
  return (
    <section
      aria-labelledby={HEADING_ID}
      className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5"
    >
      <h2 id={HEADING_ID} className="text-lg font-semibold">
        {tLink("yourWork")}
      </h2>
      {assignment?.restricted ? (
        <p role="status" className="rounded-control bg-warning-subtle p-3 text-sm">
          {tStudent("restricted")}
        </p>
      ) : null}
      {isRunning ? (
        <p className="text-sm">
          {t(link.durationMinutes || link.closesAt ? "runningNoteTimed" : "runningNote")}
        </p>
      ) : null}
      {!isRunning && used && assignment ? (
        <LastHandIn item={assignment} resultHref={resultHref} isResultMain={!canAct} />
      ) : null}
      {canStart && !isRunning && !used ? <AttemptRules rules={link} /> : null}
      {children}
      {conflict ? (
        <DeviceConflictNotice
          code={conflict}
          isGuest={isGuest}
          onRetry={act}
          isRetrying={isStarting}
          retryRef={retryRef}
        />
      ) : null}
      {canAct ? (
        <div className="flex flex-wrap items-center gap-3">
          {conflict ? null : (
            <Button
              ref={startRef}
              variant="primary"
              icon={<Icon icon={Play} />}
              label={t(isRunning ? "continue" : used ? "startAgain" : "start")}
              isLoading={isStarting}
              onClick={act}
            />
          )}
          {link.maxAttempts && used ? (
            <span className="text-sm text-fg-muted">
              {t("attemptsUsed", { used, max: link.maxAttempts })}
            </span>
          ) : null}
        </div>
      ) : isUsedUp ? (
        <p className="text-sm text-fg-muted">{tLink("noMoreAttempts")}</p>
      ) : null}
      {error && !conflict ? (
        <p role="alert" className="text-sm text-danger">
          {getApiErrorMessage(error, tRoot, { codeMessages: EXAM_LINK_ERROR_MESSAGES })}
        </p>
      ) : null}
    </section>
  );
}
