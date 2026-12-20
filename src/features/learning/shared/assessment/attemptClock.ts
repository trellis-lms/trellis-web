/**
 * The sample's class clock does not move, so a start and a hand-in would carry the same instant.
 * The attempt clock is the class clock plus the real time since the attempt began, so duration,
 * leave times and the countdown are real gaps on the clock the rest of the attempt uses. The real
 * start is kept in the browser, so a reload carries on the same clock instead of restarting.
 */
const ATTEMPT_START_STORAGE_PREFIX = "trellis.attemptStart.";

export function readAttemptStart(attemptId: string): number | undefined {
  try {
    const value = Number(window.localStorage.getItem(ATTEMPT_START_STORAGE_PREFIX + attemptId));
    return Number.isFinite(value) && value > 0 ? value : undefined;
  } catch {
    return undefined;
  }
}

export function writeAttemptStart(attemptId: string, realMs: number) {
  try {
    window.localStorage.setItem(ATTEMPT_START_STORAGE_PREFIX + attemptId, String(realMs));
  } catch {
    // Private mode or a full store: the clock falls back to the class clock after a reload.
  }
}

/** The attempt clock now, as a UTC instant; the class clock when the start is unknown. */
export function attemptClockNow(attemptId: string, classNow: string, realNow = Date.now()): string {
  const start = readAttemptStart(attemptId);
  return start === undefined ? classNow : new Date(Date.parse(classNow) + realNow - start).toISOString();
}
