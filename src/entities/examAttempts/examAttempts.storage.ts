import type { LeaveRequest } from "./examAttempts.types";

/*
 * What this device keeps about an attempt, outside the server's answers: the leaves that have not
 * reached the server yet, so a reload or a lost connection resends them.
 */
const PENDING_LEAVES_PREFIX = "trellis.pendingLeaves.";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Private mode or a full store: the page still works, it only forgets across a reload.
  }
}

export function readPendingLeaves(attemptId: string): LeaveRequest[] {
  try {
    const value: unknown = JSON.parse(read(PENDING_LEAVES_PREFIX + attemptId) ?? "[]");
    return Array.isArray(value) ? (value as LeaveRequest[]) : [];
  } catch {
    return [];
  }
}
export const writePendingLeaves = (attemptId: string, leaves: readonly LeaveRequest[]) =>
  write(PENDING_LEAVES_PREFIX + attemptId, leaves.length ? JSON.stringify(leaves) : null);
