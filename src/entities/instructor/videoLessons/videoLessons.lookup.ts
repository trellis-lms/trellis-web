import {
  CONTENT_LANGUAGES,
  FAILURE_CODES,
  TRACK_KINDS,
} from "@/entities/learning/videoStudy/videoStudy.constants";
import { VIDEO_FIXTURES, findVideoFixture } from "@/entities/learning/videoStudy/videoStudy.fixtures";
import type { TranscriptSegment, TranscriptView } from "@/entities/learning/videoStudy/videoStudy.types";
import type { Locale } from "@/i18n/routing";
import { isChineseLesson, defaultReading } from "./videoLessons.chinese";
import { draftFromCaptions, draftFromTranscript } from "./videoLessons.drafts";
import { withSuggestions } from "./videoLessons.editing";
import type { VideoLessonDraft } from "./videoLessons.types";

/** Why a pasted link did not become a lesson. Each value is also an i18n key segment. */
export const LOOKUP_FAILURES = {
  NO_CAPTIONS: FAILURE_CODES.NO_CAPTIONS,
  LANGUAGE_MISSING: FAILURE_CODES.LANGUAGE_UNAVAILABLE,
  UNAVAILABLE: FAILURE_CODES.VIDEO_UNAVAILABLE,
  NOT_EMBEDDABLE: "notEmbeddable",
} as const;
export type LookupFailure = (typeof LOOKUP_FAILURES)[keyof typeof LOOKUP_FAILURES];

export type VideoFacts = { title: string; channel: string; durationSeconds: number };
export type LookupResult = { facts?: VideoFacts } & (
  { ok: true; view: TranscriptView } | { ok: false; failure: LookupFailure; languages?: readonly string[] }
);

/** Languages a teacher can make a lesson in. */
export const LESSON_LANGUAGES: readonly string[] = [
  CONTENT_LANGUAGES.EN,
  CONTENT_LANGUAGES.ZH,
  CONTENT_LANGUAGES.JA,
  CONTENT_LANGUAGES.KO,
  CONTENT_LANGUAGES.ES,
  CONTENT_LANGUAGES.FR,
];

/** The sample film an uploaded file borrows its picture and transcript from: the mock recognises no speech. */
const UPLOAD_SAMPLE_ID = "R6MlUcmOul8";
/** Links that show a failure; neither is a real video. */
const SAMPLE_FAILURES: Readonly<Record<string, LookupFailure>> = {
  privateVid1: LOOKUP_FAILURES.UNAVAILABLE,
  noEmbedVid1: LOOKUP_FAILURES.NOT_EMBEDDABLE,
};
/** Captions a speech service was unsure of, by the time they start. */
const UNCLEAR_STARTS: Readonly<Record<string, readonly number[]>> = {
  R6MlUcmOul8: [241_500, 302_500, 345_000],
  eRsGyueVLvQ: [207_250],
};

const factsOf = ({ source }: TranscriptView): VideoFacts => ({
  title: source.title,
  channel: source.channel,
  durationSeconds: source.durationSeconds,
});

/** Languages the video has captions for, translations made by a machine left out. */
export function captionLanguages(view: TranscriptView): string[] {
  return [
    ...new Set(
      view.tracks.filter((track) => track.kind === TRACK_KINDS.MANUAL).map((track) => track.language),
    ),
  ];
}

/** What the caption service would answer. A video the sample does not know has no captions. */
export function lookUpVideo(videoId: string, language: string): LookupResult {
  const failure = SAMPLE_FAILURES[videoId];
  if (failure) return { ok: false, failure };
  const view = findVideoFixture(videoId);
  if (!view) return { ok: false, failure: LOOKUP_FAILURES.NO_CAPTIONS };
  const languages = captionLanguages(view);
  return languages.includes(language)
    ? { ok: true, view, facts: factsOf(view) }
    : { ok: false, failure: LOOKUP_FAILURES.LANGUAGE_MISSING, languages, facts: factsOf(view) };
}

export function lessonFromView(view: TranscriptView, language: string, locale: Locale): VideoLessonDraft {
  const draft = draftFromTranscript(view, language);
  return withSuggestions(
    isChineseLesson(language) ? { ...draft, reading: defaultReading(language) } : draft,
    view.glossary,
    locale,
    UNCLEAR_STARTS[view.source.videoId] ?? [],
  );
}

/** A linked video with the teacher's own caption file. */
export function lessonFromCaptions(
  videoId: string,
  language: string,
  cues: TranscriptSegment[],
  locale: Locale,
): VideoLessonDraft {
  return withSuggestions(draftFromCaptions(videoId, language, cues), {}, locale, []);
}

const FILE_EXTENSION = /\.[^.]+$/;

/** A video file, with its own captions when the teacher dropped both. */
export function lessonFromUpload(
  fileName: string,
  language: string,
  cues: TranscriptSegment[] | undefined,
  locale: Locale,
): VideoLessonDraft {
  const sample = findVideoFixture(UPLOAD_SAMPLE_ID);
  const base =
    cues || !sample
      ? lessonFromCaptions(UPLOAD_SAMPLE_ID, language, cues ?? [], locale)
      : lessonFromView(sample, CONTENT_LANGUAGES.EN, locale);
  return { ...base, title: fileName.replace(FILE_EXTENSION, ""), channel: "", uploadName: fileName };
}

export type LibraryVideo = { view: TranscriptView; language: string; sentences: number };

/** Videos whose captions are already here, one row per language a lesson can be made in. */
export function libraryVideos(): LibraryVideo[] {
  return VIDEO_FIXTURES.flatMap((view) =>
    captionLanguages(view)
      .filter((language) => language === CONTENT_LANGUAGES.EN || language === CONTENT_LANGUAGES.ZH)
      .map((language) => ({ view, language, sentences: view.segmentsByTrack[language]?.length ?? 0 })),
  );
}
