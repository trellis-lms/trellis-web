import { readPending, writePending } from "@/shared/lib/pendingStore";
import type { LeaveRequest } from "./examAttempts.types";

/** The leaves of an attempt that have not reached the server yet. */
const PENDING_LEAVES_PREFIX = "trellis.pendingLeaves.";

export const readPendingLeaves = (attemptId: string) =>
  readPending<LeaveRequest>(PENDING_LEAVES_PREFIX + attemptId);
export const writePendingLeaves = (attemptId: string, leaves: readonly LeaveRequest[]) =>
  writePending(PENDING_LEAVES_PREFIX + attemptId, leaves);
