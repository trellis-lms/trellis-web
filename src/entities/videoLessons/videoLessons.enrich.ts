import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { TranscriptSegment } from "@/entities/learning/videoStudy/videoStudy.types";

/** Gives each sentence without a meaning the one of the caption with the same text. */
export function withMeanings(
  draft: VideoLessonDraft,
  segments: readonly TranscriptSegment[],
  translated: readonly TranscriptSegment[],
): VideoLessonDraft {
  const meanings = new Map(segments.map((segment, index) => [segment.text, translated[index]?.text ?? ""]));
  let isChanged = false;
  const translations = draft.cues.map((cue, index) => {
    const own = draft.translations[index] ?? "";
    const meaning = own || (meanings.get(cue.text) ?? "");
    isChanged ||= meaning !== own;
    return meaning;
  });
  return isChanged ? { ...draft, translations } : draft;
}

/** Gives each sentence without readings the pieces of the caption with the same text. */
export function withReadingPieces(
  draft: VideoLessonDraft,
  read: readonly TranscriptSegment[],
): VideoLessonDraft {
  const pieces = new Map(read.map((segment) => [segment.text, segment.pieces]));
  let isChanged = false;
  const cues = draft.cues.map((cue) => {
    const found = cue.pieces?.length ? undefined : pieces.get(cue.text);
    if (!found) return cue;
    isChanged = true;
    return { ...cue, pieces: found };
  });
  return isChanged ? { ...draft, cues } : draft;
}
