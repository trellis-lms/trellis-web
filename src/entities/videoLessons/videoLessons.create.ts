import type { Locale } from "@/i18n/routing";
import { defaultReading, isChineseLesson } from "@/entities/instructor/videoLessons/videoLessons.chinese";
import {
  LOOKUP_FAILURES,
  type LookupFailure,
} from "@/entities/instructor/videoLessons/videoLessons.constants";
import { withSuggestions } from "@/entities/instructor/videoLessons/videoLessons.editing";
import type { VideoLessonDraft } from "@/entities/instructor/videoLessons/videoLessons.types";
import type { TranscriptResponse } from "@/entities/learning/videoStudy/videoStudy.api";
import { CONTENT_LANGUAGES } from "@/entities/learning/videoStudy/videoStudy.constants";
import { toTranscriptView } from "@/entities/learning/videoStudy/videoStudy.mapping";

const FAILURES: Partial<Record<NonNullable<TranscriptResponse["failureCode"]>, LookupFailure>> = {
  NO_CAPTIONS: LOOKUP_FAILURES.NO_CAPTIONS,
  LANGUAGE_UNAVAILABLE: LOOKUP_FAILURES.LANGUAGE_MISSING,
  VIDEO_UNAVAILABLE: LOOKUP_FAILURES.UNAVAILABLE,
  LOGIN_REQUIRED: LOOKUP_FAILURES.UNAVAILABLE,
  EMBED_DISABLED: LOOKUP_FAILURES.NOT_EMBEDDABLE,
};

/** Why a transcript did not come; whatever is not about the video itself may work later. */
export const lookupFailureOf = ({ failureCode }: TranscriptResponse): LookupFailure =>
  (failureCode && FAILURES[failureCode]) ?? LOOKUP_FAILURES.SERVICE;

/** A lesson from a transcript of the server, with sentences picked for the teacher to check. */
export function lessonFromTranscript(response: TranscriptResponse, locale: Locale): VideoLessonDraft {
  const { source, tracks, segmentsByTrack } = toTranscriptView(response);
  const track = tracks[0];
  // A language the app has no name of its own for is kept as the server names it.
  const language = track && track.language !== CONTENT_LANGUAGES.UNKNOWN ? track.language : response.language;
  return withSuggestions(
    {
      videoId: source.videoId,
      title: source.title,
      channel: source.channel,
      durationSeconds: source.durationSeconds,
      language,
      cues: track ? (segmentsByTrack[track.id] ?? []) : [],
      translations: [],
      keyCueIndexes: [],
      vocabulary: [],
      cueFlags: {},
      transcriptId: response.id,
      isStored: true,
      ...(isChineseLesson(language) ? { reading: defaultReading(language) } : {}),
    },
    {},
    locale,
    [],
  );
}
