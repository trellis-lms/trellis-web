import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";
import {
  STUDY_STORES,
  deleteRecord,
  isStudyDatabaseAvailable,
  readRecord,
  writeRecord,
} from "../shared/studyDatabase";
import { ASR_MODEL_ID, isCaptureLanguage, type CaptureLanguage } from "./capture.constants";

/**
 * Transcripts made by listening: private per learner, stored in IndexedDB until Phase 2 moves
 * them to per-learner backend storage (plan TL-7, Q4). Never shared across learners.
 */
export type CapturedTranscript = {
  videoId: string;
  language: CaptureLanguage;
  /** Which model wrote it, so a later model change can tell old transcripts apart. */
  model: string;
  segments: TranscriptSegment[];
  updatedAt: string;
};

function isSegment(value: unknown): value is TranscriptSegment {
  if (typeof value !== "object" || value === null) return false;
  return (
    typeof Reflect.get(value, "startMs") === "number" &&
    typeof Reflect.get(value, "endMs") === "number" &&
    typeof Reflect.get(value, "text") === "string"
  );
}

/** Storage is outside the app's control (another version, a manual edit), so records are checked. */
function toTranscript(value: unknown): CapturedTranscript | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const videoId: unknown = Reflect.get(value, "videoId");
  const language: unknown = Reflect.get(value, "language");
  const model: unknown = Reflect.get(value, "model");
  const segments: unknown = Reflect.get(value, "segments");
  const updatedAt: unknown = Reflect.get(value, "updatedAt");
  if (
    typeof videoId !== "string" ||
    typeof language !== "string" ||
    !isCaptureLanguage(language) ||
    !Array.isArray(segments) ||
    typeof updatedAt !== "string"
  ) {
    return undefined;
  }
  return {
    videoId,
    language,
    model: typeof model === "string" ? model : ASR_MODEL_ID,
    segments: segments.filter(isSegment),
    updatedAt,
  };
}

/** `undefined` when there is none, or when the browser has no IndexedDB (private modes may not). */
export async function readCapturedTranscript(videoId: string): Promise<CapturedTranscript | undefined> {
  if (!isStudyDatabaseAvailable()) return undefined;
  try {
    return toTranscript(await readRecord(STUDY_STORES.CAPTURED_TRANSCRIPTS, videoId));
  } catch {
    return undefined;
  }
}

export async function saveCapturedTranscript(transcript: CapturedTranscript): Promise<void> {
  if (!isStudyDatabaseAvailable()) return;
  await writeRecord(STUDY_STORES.CAPTURED_TRANSCRIPTS, transcript);
}

export async function deleteCapturedTranscript(videoId: string): Promise<void> {
  if (!isStudyDatabaseAvailable()) return;
  await deleteRecord(STUDY_STORES.CAPTURED_TRANSCRIPTS, videoId);
}
