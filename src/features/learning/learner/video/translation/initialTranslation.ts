import { TRACK_KINDS } from "@/entities/learning/videoStudy/videoStudy.constants";
import type { TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import {
  MACHINE_TRANSLATION_TARGETS,
  MISSING_LANGUAGE_QUERY,
  machineTranslationId,
} from "./translation.constants";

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

/**
 * The translation a video opens with when it has no captions in the language the learner asked for:
 * into that language, made now if nobody has yet. None when it is not a language to translate into.
 */
export function missingLanguageTranslationOf(language: string): string | undefined {
  return MACHINE_TRANSLATION_TARGETS.some((target) => target === language)
    ? machineTranslationId(language)
    : undefined;
}

/** A study address, with its transcript named, that also says which language the video lacks. */
export function withMissingLanguage(path: string, language: string | undefined): string {
  return language ? `${path}&${new URLSearchParams({ [MISSING_LANGUAGE_QUERY]: language })}` : path;
}
