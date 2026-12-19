import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";

/**
 * The mock has no backend, so the instructor sample (and the few options the owner picks) live in this
 * browser's localStorage. Bump the version whenever a fixture or the model shape changes: a snapshot
 * of another version is dropped and the sample is seeded again.
 */
export const INSTRUCTOR_PREVIEW_STORAGE = { VERSION: 5, KEY_PREFIX: "trellis.instructorPreview.v" } as const;
const STORAGE_KEY = `${INSTRUCTOR_PREVIEW_STORAGE.KEY_PREFIX}${INSTRUCTOR_PREVIEW_STORAGE.VERSION}`;

export type InstructorPreviewSnapshot = {
  version: typeof INSTRUCTOR_PREVIEW_STORAGE.VERSION;
  /** Sample data is owned by the signed-in account, so another account must not read it. */
  userId: string;
  model: InstructorModel;
  classNow: string;
  selectedBanks: Record<ContentArea, string>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isSnapshot(value: unknown, userId: string): value is InstructorPreviewSnapshot {
  return (
    isRecord(value) &&
    value.version === INSTRUCTOR_PREVIEW_STORAGE.VERSION &&
    value.userId === userId &&
    isRecord(value.model) &&
    Array.isArray(value.model.courses) &&
    Array.isArray(value.model.assessmentSessions) &&
    Array.isArray(value.model.questionBanks) &&
    typeof value.classNow === "string" &&
    isRecord(value.selectedBanks)
  );
}

/** Null on the server, on a missing or unreadable entry, and on another version or account. */
export function readInstructorSnapshot(userId: string): InstructorPreviewSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isSnapshot(parsed, userId) ? parsed : null;
  } catch {
    // Blocked storage or a corrupt entry: start from the seed.
    return null;
  }
}

export function writeInstructorSnapshot(snapshot: InstructorPreviewSnapshot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Quota exceeded or storage blocked: the sample keeps working for this page view.
  }
}

export function clearInstructorSnapshot(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing stored that could be cleared.
  }
}
