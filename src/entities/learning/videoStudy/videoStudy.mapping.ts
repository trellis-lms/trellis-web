import type {
  BackendFailureCode,
  ReadingPieceResponse,
  ReadingsResponse,
  TranscriptResponse,
} from "./videoStudy.api";
import {
  BACKEND_TRACK_KINDS,
  BACKEND_TRANSCRIPT_STATUSES,
  CONTENT_LANGUAGES,
  FAILURE_CODES,
  GENERATED_TRACK_SUFFIX,
  TRACK_KINDS,
  type TrackKind,
  TRANSCRIPT_STATUSES,
  type ContentLanguage,
  type FailureCode,
  type TranscriptStatus,
} from "./videoStudy.constants";
import { matchingPieces } from "./videoStudy.pronunciation";
import type { CaptionTrack, ReadingPiece, TranscriptSegment, TranscriptView } from "./videoStudy.types";

const YOUTUBE_WATCH_URL = "https://www.youtube.com/watch?v=";

const FAILURES: Record<BackendFailureCode, FailureCode> = {
  NO_CAPTIONS: FAILURE_CODES.NO_CAPTIONS,
  VIDEO_UNAVAILABLE: FAILURE_CODES.VIDEO_UNAVAILABLE,
  LOGIN_REQUIRED: FAILURE_CODES.LOGIN_REQUIRED,
  LANGUAGE_UNAVAILABLE: FAILURE_CODES.LANGUAGE_UNAVAILABLE,
  UPSTREAM_BLOCKED: FAILURE_CODES.UPSTREAM_BLOCKED,
  UPSTREAM_ERROR: FAILURE_CODES.UPSTREAM_ERROR,
  // Passing troubles of one source read the same to a learner: try again later.
  RATE_LIMITED: FAILURE_CODES.UPSTREAM_ERROR,
  TIMEOUT: FAILURE_CODES.UPSTREAM_ERROR,
  INCOMPLETE: FAILURE_CODES.UPSTREAM_ERROR,
  EMBED_DISABLED: FAILURE_CODES.VIDEO_UNAVAILABLE,
};

const STATUSES: Record<TranscriptResponse["status"], TranscriptStatus> = {
  [BACKEND_TRANSCRIPT_STATUSES.PENDING]: TRANSCRIPT_STATUSES.PENDING,
  [BACKEND_TRANSCRIPT_STATUSES.READY]: TRANSCRIPT_STATUSES.READY,
  [BACKEND_TRANSCRIPT_STATUSES.FAILED]: TRANSCRIPT_STATUSES.FAILED,
};

/** A language the UI has a name for; anything else shows as "unknown" rather than a raw code. */
export function toContentLanguage(code: string): ContentLanguage {
  const base = code.toLowerCase().split("-")[0];
  return Object.values(CONTENT_LANGUAGES).find((language) => language === base) ?? CONTENT_LANGUAGES.UNKNOWN;
}

/**
 * The language of a track's lines: the app's own code, or the captions' base tag for a language it
 * has none for, so they are still translated, saved and kept under what they are.
 */
export function trackLanguageTag(track: CaptionTrack | undefined): string {
  if (!track) return CONTENT_LANGUAGES.UNKNOWN;
  if (track.language !== CONTENT_LANGUAGES.UNKNOWN || !track.sourceTag) return track.language;
  return track.sourceTag.toLowerCase().split("-")[0] ?? CONTENT_LANGUAGES.UNKNOWN;
}

export function transcriptStatusOf(response: TranscriptResponse): TranscriptStatus {
  return STATUSES[response.status];
}

/** A failed transcript without a code (not expected) counts as an upstream error. */
export function failureCodeOf(response: TranscriptResponse): FailureCode {
  return response.failureCode ? FAILURES[response.failureCode] : FAILURE_CODES.UPSTREAM_ERROR;
}

const JAPANESE_TAG = /^ja(-([a-z]{2}|\d{3}))?$/i;
const SIMPLIFIED_CHINESE_TAGS: readonly string[] = ["zh", "zh-cn", "zh-hans", "zh-sg"];

/** The languages the backend reads: Japanese and Simplified Chinese. It refuses any other with a 422. */
export function hasReadingsService(tag: string): boolean {
  return JAPANESE_TAG.test(tag) || SIMPLIFIED_CHINESE_TAGS.includes(tag.toLowerCase());
}

/** One piece as the app keeps it: no empty readings, and the doubt as a flag. */
export function toReadingPiece({ text, readings, uncertain }: ReadingPieceResponse): ReadingPiece {
  return { text, ...(readings ? { readings } : {}), ...(uncertain ? { isUncertain: true } : {}) };
}

/**
 * The segments with their pieces. Lines carry no times, so they are matched by position, and only when
 * every one of them spells its segment: otherwise they are for other text and none is used.
 */
export function segmentsWithReadings(
  segments: readonly TranscriptSegment[],
  lines: ReadingsResponse["lines"],
): readonly TranscriptSegment[] {
  if (!lines.length || lines.length !== segments.length) return segments;
  const read = segments.map((segment, index) => ({
    ...segment,
    pieces: matchingPieces(segment.text, lines[index]?.pieces.map(toReadingPiece)),
  }));
  return read.every((segment) => segment.pieces) ? read : segments;
}

/** The one reading of a backend caption track's kind: `kind` means nothing unless it is known. */
export function trackKindOf(
  kind: (typeof BACKEND_TRACK_KINDS)[keyof typeof BACKEND_TRACK_KINDS] | undefined,
  isKnown: boolean | undefined,
): TrackKind {
  if (isKnown === false) return TRACK_KINDS.UNKNOWN;
  return kind === BACKEND_TRACK_KINDS.GENERATED ? TRACK_KINDS.GENERATED : TRACK_KINDS.MANUAL;
}

/**
 * The study screen's model of a ready backend transcript: the one track the worker chose, plus
 * the translation when one was asked for and found. There is no licence evidence or glossary yet.
 */
export function toTranscriptView(response: TranscriptResponse): TranscriptView {
  const language = toContentLanguage(response.track?.sourceLanguage ?? response.language);
  const kind = trackKindOf(response.track?.kind, response.track?.kindKnown);
  const isGenerated = kind === TRACK_KINDS.GENERATED;
  const study: CaptionTrack = {
    id: isGenerated ? `${language}${GENERATED_TRACK_SUFFIX}` : language,
    language,
    kind,
    sourceTag: response.track?.sourceLanguage ?? response.language,
  };
  const tracks: CaptionTrack[] = [study];
  const segmentsByTrack: TranscriptView["segmentsByTrack"] = { [study.id]: response.segments };
  if (response.translateTo && response.translation.length > 0) {
    const translation: CaptionTrack = {
      id: response.translateTo,
      language: toContentLanguage(response.translateTo),
      kind: TRACK_KINDS.TRANSLATED,
    };
    tracks.push(translation);
    segmentsByTrack[translation.id] = response.translation;
  }
  const lastEndMs = response.segments.at(-1)?.endMs ?? 0;
  return {
    status: transcriptStatusOf(response),
    source: {
      videoId: response.videoId,
      title: response.video?.title ?? "",
      channel: response.video?.channelName ?? "",
      durationSeconds: Math.round(lastEndMs / 1000),
      excerptStartMs: 0,
      excerptEndMs: 0,
      license: { name: "", evidenceUrl: "", attribution: "" },
      sourceUrl: `${YOUTUBE_WATCH_URL}${response.videoId}`,
    },
    tracks,
    segmentsByTrack,
    glossary: {},
    storedTranslations: response.availableTranslations,
  };
}
