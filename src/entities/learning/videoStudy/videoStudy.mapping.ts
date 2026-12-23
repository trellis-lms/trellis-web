import type { BackendFailureCode, TranscriptResponse } from "./videoStudy.api";
import {
  BACKEND_TRACK_KINDS,
  BACKEND_TRANSCRIPT_STATUSES,
  CONTENT_LANGUAGES,
  FAILURE_CODES,
  GENERATED_TRACK_SUFFIX,
  TRACK_KINDS,
  TRANSCRIPT_STATUSES,
  type ContentLanguage,
  type FailureCode,
  type TranscriptStatus,
} from "./videoStudy.constants";
import type { CaptionTrack, TranscriptView } from "./videoStudy.types";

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

export function transcriptStatusOf(response: TranscriptResponse): TranscriptStatus {
  return STATUSES[response.status];
}

/** A failed transcript without a code (not expected) counts as an upstream error. */
export function failureCodeOf(response: TranscriptResponse): FailureCode {
  return response.failureCode ? FAILURES[response.failureCode] : FAILURE_CODES.UPSTREAM_ERROR;
}

/**
 * The study screen's model of a ready backend transcript: the one track the worker chose, plus
 * the translation when one was asked for and found. There is no licence evidence or glossary yet.
 */
export function toTranscriptView(response: TranscriptResponse): TranscriptView {
  const language = toContentLanguage(response.track?.sourceLanguage ?? response.language);
  const isGenerated = response.track?.kind === BACKEND_TRACK_KINDS.GENERATED;
  const study: CaptionTrack = {
    id: isGenerated ? `${language}${GENERATED_TRACK_SUFFIX}` : language,
    language,
    kind: isGenerated ? TRACK_KINDS.GENERATED : TRACK_KINDS.MANUAL,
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
      title: response.video?.title ?? response.videoId,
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
