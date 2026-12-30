import { TRACK_KINDS } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import { machineTranslationId } from "./translation.constants";

/**
 * The translation a video opens with: one it already has in the reader's own language, a caption
 * track or a saved translation. None is made here; asking for one stays the learner's choice.
 */
export function initialTranslationOf(
  video: TranscriptView,
  studyTrackId: string,
  locale: string,
): string | undefined {
  const studied = video.tracks.find((track) => track.id === studyTrackId);
  if (studied?.language === locale) return undefined;
  const own = video.tracks.find(
    (track) => track.id !== studyTrackId && track.kind !== TRACK_KINDS.GENERATED && track.language === locale,
  );
  if (own) return own.id;
  return video.storedTranslations?.includes(locale) ? machineTranslationId(locale) : undefined;
}
