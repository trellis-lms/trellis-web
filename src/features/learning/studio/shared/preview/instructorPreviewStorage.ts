import { MESSAGE_STATES } from "@/entities/messaging/messaging.constants";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { ContentArea } from "@/entities/instructor/questions/questionBank.types";

/**
 * The mock has no backend, so the instructor sample (and the few options the owner picks) live in this
 * browser's localStorage. The sample is one shared world, not one per account: the teacher and the
 * students of the sample read and write the same rounds, hand-ins and results. Bump the version whenever a fixture or the model shape changes: a snapshot
 * of another version is dropped and the sample is seeded again.
 */
export const INSTRUCTOR_PREVIEW_STORAGE = { VERSION: 46, KEY_PREFIX: "trellis.instructorPreview.v" } as const;
const STORAGE_KEY = `${INSTRUCTOR_PREVIEW_STORAGE.KEY_PREFIX}${INSTRUCTOR_PREVIEW_STORAGE.VERSION}`;

export type InstructorPreviewSnapshot = {
  version: typeof INSTRUCTOR_PREVIEW_STORAGE.VERSION;
  model: InstructorModel;
  classNow: string;
  selectedBanks: Record<ContentArea, string>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isSnapshot(value: unknown): value is InstructorPreviewSnapshot {
  return (
    isRecord(value) &&
    value.version === INSTRUCTOR_PREVIEW_STORAGE.VERSION &&
    isRecord(value.model) &&
    Array.isArray(value.model.teachingCohorts) &&
    Array.isArray(value.model.assessmentSessions) &&
    Array.isArray(value.model.questionBanks) &&
    Array.isArray(value.model.videoLessons) &&
    Array.isArray(value.model.reviewCards) &&
    Array.isArray(value.model.reviewLogs) &&
    Array.isArray(value.model.exerciseAttempts) &&
    Array.isArray(value.model.sentenceCardSettings) &&
    Array.isArray(value.model.reviewGuideSeen) &&
    Array.isArray(value.model.startGuideHidden) &&
    Array.isArray(value.model.reviewGameRuns) &&
    Array.isArray(value.model.selfStudySets) &&
    Array.isArray(value.model.selfStudyRuns) &&
    Array.isArray(value.model.mistakeRetries) &&
    Array.isArray(value.model.inboxReads) &&
    Array.isArray(value.model.classPosts) &&
    isRecord(value.model.messaging) &&
    Array.isArray(value.model.messaging.conversations) &&
    Array.isArray(value.model.messaging.messages) &&
    typeof value.classNow === "string" &&
    isRecord(value.selectedBanks)
  );
}

/** A message still "sending" when the page closed will never be settled; it becomes one to retry. */
function settleInterruptedMessages(snapshot: InstructorPreviewSnapshot): InstructorPreviewSnapshot {
  const { messaging } = snapshot.model;
  return {
    ...snapshot,
    model: {
      ...snapshot.model,
      messaging: {
        ...messaging,
        messages: messaging.messages.map((item) =>
          item.state === MESSAGE_STATES.SENDING ? { ...item, state: MESSAGE_STATES.ERROR } : item,
        ),
      },
    },
  };
}

/** Null on the server, on a missing or unreadable entry, and on another version. */
export function readInstructorSnapshot(): InstructorPreviewSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isSnapshot(parsed) ? settleInterruptedMessages(parsed) : null;
  } catch {
    // Blocked storage or a corrupt entry: start from the seed.
    return null;
  }
}

/**
 * Every version keeps its own key, so an old sample is never read by newer code but would also pile
 * up until the browser's storage quota refuses the write that saves the teacher's work.
 */
function removeOtherVersions(): void {
  for (const key of Object.keys(window.localStorage))
    if (key.startsWith(INSTRUCTOR_PREVIEW_STORAGE.KEY_PREFIX) && key !== STORAGE_KEY)
      window.localStorage.removeItem(key);
}

export function writeInstructorSnapshot(snapshot: InstructorPreviewSnapshot): void {
  try {
    removeOtherVersions();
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
