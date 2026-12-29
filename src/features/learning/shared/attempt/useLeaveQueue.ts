"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import { deviceConflictOf } from "@/entities/examAttempts/examAttempts.conflict";
import {
  ATTEMPT_BATCH_MAX,
  LEAVE_KINDS,
  RETRY_DELAY_MS,
} from "@/entities/examAttempts/examAttempts.constants";
import { useRecordLeaves } from "@/entities/examAttempts/examAttempts.queries";
import { readPendingLeaves, writePendingLeaves } from "@/entities/examAttempts/examAttempts.storage";
import type { LeaveRequest, LeaveState } from "@/entities/examAttempts/examAttempts.types";
import { INTEGRITY_KINDS } from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { IntegrityEvent } from "@/entities/learning/assessment/assessmentRuntime.types";
import { ApiError, isFeatureDisabled } from "@/shared/api/apiError";
import { isOutcomeUnknown } from "@/shared/hooks/useAttemptKey";
import { HTTP_STATUS } from "@/shared/constants/http";

const toLeave = (event: IntegrityEvent): LeaveRequest => ({
  clientEventId: event.id,
  kind: event.kind === INTEGRITY_KINDS.FULLSCREEN_EXIT ? LEAVE_KINDS.FULL_SCREEN_LEFT : LEAVE_KINDS.LEFT,
  leftAt: event.leftAt,
  returnedAt: event.returnedAt,
});

/**
 * Leaves on their way to the server. Each carries its own `clientEventId`, so one sent twice
 * counts once; they are kept in this browser until the server has them, so a lost connection or
 * a reload sends them later (the server keeps their device times). `onRecorded` gets the count
 * after each answer.
 */
export function useLeaveQueue(
  attemptId: string,
  onRecorded: (state: LeaveState) => void,
  onDeviceConflict: () => void,
) {
  const record = useRecordLeaves();
  const sending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function flush() {
    clearTimeout(timer.current);
    if (sending.current) return;
    const queue = readPendingLeaves(attemptId);
    const batch = queue.slice(0, ATTEMPT_BATCH_MAX);
    if (!batch.length) return;
    if (!navigator.onLine) return; // the `online` event sends them
    sending.current = true;
    const sent = new Set(batch.map((leave) => leave.clientEventId));
    const drop = () =>
      writePendingLeaves(
        attemptId,
        readPendingLeaves(attemptId).filter((leave) => !sent.has(leave.clientEventId)),
      );
    let more = false;
    try {
      const state = await record.mutateAsync({ attemptId, leaves: batch });
      drop();
      onRecorded(state);
      more = readPendingLeaves(attemptId).length > 0;
    } catch (cause) {
      const retry =
        isOutcomeUnknown(cause) || (ApiError.is(cause) && cause.status === HTTP_STATUS.TOO_MANY_REQUESTS);
      if (retry) timer.current = setTimeout(() => void flush(), RETRY_DELAY_MS);
      // Refused for where it came from, or the session ended: kept for when this browser may write again.
      else if (deviceConflictOf(cause)) onDeviceConflict();
      // Exams are switched off for now: kept, and sent with the next leave or visit.
      else if (isFeatureDisabled(cause)) return;
      // Refused for good (the paper is over, or the leave does not fit): sending it again changes nothing.
      else if (!ApiError.is(cause) || cause.status !== HTTP_STATUS.UNAUTHORIZED) drop();
    } finally {
      sending.current = false;
    }
    if (more) void flush();
  }

  // Leaves from before a reload, and from while the connection was gone, go out when it is back.
  const send = useEffectEvent(() => void flush());
  useEffect(() => {
    const onOnline = () => send();
    send();
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      clearTimeout(timer.current);
    };
  }, [attemptId]);

  return (event: IntegrityEvent) => {
    writePendingLeaves(attemptId, [...readPendingLeaves(attemptId), toLeave(event)]);
    void flush();
  };
}
