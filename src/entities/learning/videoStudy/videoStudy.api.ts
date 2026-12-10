import { get, post, put } from "@/shared/api/http";
import type { components } from "@/shared/api/generated/openapi";

export type TranscriptResponse = components["schemas"]["TranscriptView"];
export type RequestTranscriptBody = components["schemas"]["RequestTranscriptRequest"];
export type TranslationResponse = components["schemas"]["TranslationView"];
export type SaveTranslationBody = components["schemas"]["SaveTranslationRequest"];
export type PracticeAnswerBody = components["schemas"]["RecordPracticeAnswerRequest"];
export type PracticeAnswerResponse = components["schemas"]["PracticeAnswerView"];
export type BackendFailureCode = NonNullable<TranscriptResponse["failureCode"]>;

export const VIDEO_TRANSCRIPTS_PATH = "/api/video-transcripts";
export const VIDEO_TRANSCRIPT_PATH = `${VIDEO_TRANSCRIPTS_PATH}/:id`;
export const VIDEO_TRANSLATION_PATH = `${VIDEO_TRANSCRIPT_PATH}/translations/:language`;

export const VIDEO_PRACTICE_ANSWERS_PATH = "/api/video-practice/answers";

/** Answered practice exercises, kept for the learner's progress and lessons. */
export const videoPracticeApi = {
  recordAnswer: (body: PracticeAnswerBody) => post<PracticeAnswerResponse>(VIDEO_PRACTICE_ANSWERS_PATH, body),
};

/** The backend's transcript endpoints: public until sign-in exists (plan TL-7, B4). */
export const videoTranscriptApi = {
  /** Answers 202 with a pending transcript, or 200 with one already known for the same request. */
  request: (body: RequestTranscriptBody) => post<TranscriptResponse>(VIDEO_TRANSCRIPTS_PATH, body),
  detail: (id: string, signal?: AbortSignal) =>
    get<TranscriptResponse>(VIDEO_TRANSCRIPT_PATH, { pathParams: { id }, signal }),
  /** A machine translation an earlier learner saved; 404 when there is none for the language. */
  translation: (id: string, language: string, signal?: AbortSignal) =>
    get<TranslationResponse>(VIDEO_TRANSLATION_PATH, { pathParams: { id, language }, signal }),
  /** Stores this browser's translation; the first one saved for a language wins and comes back. */
  saveTranslation: (id: string, language: string, body: SaveTranslationBody) =>
    put<TranslationResponse>(VIDEO_TRANSLATION_PATH, body, { pathParams: { id, language } }),
};
