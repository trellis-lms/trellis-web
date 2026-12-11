import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";

/**
 * Captions the learner uploaded for a video that had none, kept for the lifetime of the page. A
 * module-level map, not storage: the study screen is a separate route, and nothing may persist
 * until the backend owns this data.
 */
const uploaded = new Map<string, TranscriptSegment[]>();

export function rememberUploadedCaptions(videoId: string, segments: TranscriptSegment[]): void {
  uploaded.set(videoId, segments);
}

export function readUploadedCaptions(videoId: string): TranscriptSegment[] | undefined {
  return uploaded.get(videoId);
}
