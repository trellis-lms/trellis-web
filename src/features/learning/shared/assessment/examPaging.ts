// A paper shows this many questions at a time; the question box jumps across pages.
export const QUESTIONS_PER_PAGE = 5;

// Flags are the taker's own reminders, kept in this tab only: they never reach the teacher.
const FLAG_STORAGE_PREFIX = "trellis.examFlags.";

/** The 0-based page that holds a question, given its 0-based place in the paper. */
export const pageOfQuestion = (index: number) => Math.floor(index / QUESTIONS_PER_PAGE);

export const pageCount = (total: number) => Math.max(1, Math.ceil(total / QUESTIONS_PER_PAGE));

export const questionAnchor = (index: number) => `exam-question-${index + 1}`;

export function readFlags(attemptId: string): string[] {
  try {
    const raw = window.sessionStorage.getItem(FLAG_STORAGE_PREFIX + attemptId);
    const value: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function writeFlags(attemptId: string, ids: string[]) {
  try {
    window.sessionStorage.setItem(FLAG_STORAGE_PREFIX + attemptId, JSON.stringify(ids));
  } catch {
    // Private mode or a full store: the flags still work for this page view.
  }
}
