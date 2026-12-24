import { get, post, put } from "@/shared/api/http";
import type { components } from "@/shared/api/generated/openapi";

export type TranscriptResponse = components["schemas"]["TranscriptView"];
export type RequestTranscriptBody = components["schemas"]["RequestTranscriptRequest"];
export type TranslationResponse = components["schemas"]["TranslationView"];
export type SaveTranslationBody = components["schemas"]["SaveTranslationRequest"];
export type RequestTranslationBody = components["schemas"]["RequestTranslationRequest"];
export type TranslationRequestResponse = components["schemas"]["TranslationRequestView"];
export type ReadingsResponse = components["schemas"]["TranscriptReadingView"];
export type ReadingPieceResponse = components["schemas"]["ReadingPieceView"];
export type PracticeAnswerBody = components["schemas"]["RecordPracticeAnswerRequest"];
export type PracticeAnswerResponse = components["schemas"]["PracticeAnswerView"];
export type VideoLearnerResponse = components["schemas"]["VideoLearnerView"];
export type UpdateVideoLearnerSettingsBody = components["schemas"]["UpdateVideoLearnerSettingsRequest"];
export type BackendFailureCode = NonNullable<TranscriptResponse["failureCode"]>;

export const VIDEO_TRANSCRIPTS_PATH = "/api/video-transcripts";
export const VIDEO_TRANSCRIPT_PATH = `${VIDEO_TRANSCRIPTS_PATH}/:id`;
export const VIDEO_TRANSLATION_PATH = `${VIDEO_TRANSCRIPT_PATH}/translations/:language`;
export const VIDEO_TRANSLATION_REQUESTS_PATH = `${VIDEO_TRANSCRIPT_PATH}/translation-requests`;
export const VIDEO_TRANSLATION_REQUEST_PATH = `${VIDEO_TRANSLATION_REQUESTS_PATH}/:language`;

export const VIDEO_READINGS_PATH = `${VIDEO_TRANSCRIPT_PATH}/readings`;

export const VIDEO_PRACTICE_ANSWERS_PATH = "/api/video-practice/answers";
export const VIDEO_STUDY_ME_PATH = "/api/video-study/me";
export const VIDEO_STUDY_ME_SETTINGS_PATH = `${VIDEO_STUDY_ME_PATH}/settings`;

/** Signed-in video learner profile and spaced-repetition preferences. */
export const videoStudyMeApi = {
  me: (signal?: AbortSignal) => get<VideoLearnerResponse>(VIDEO_STUDY_ME_PATH, { signal }),
  updateSettings: (body: UpdateVideoLearnerSettingsBody) =>
    put<VideoLearnerResponse>(VIDEO_STUDY_ME_SETTINGS_PATH, body),
};

/** The backend's transcript endpoints: authenticated learners with `video-study:use` (plan TL-7). */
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
  /** Asks the server to translate (browsers without a translator); 202 while the worker works. */
  requestTranslation: (id: string, body: RequestTranslationBody) =>
    post<TranslationRequestResponse>(VIDEO_TRANSLATION_REQUESTS_PATH, body, { pathParams: { id } }),
  /** Where a server translation stands; 404 when none was asked for the language. */
  translationRequest: (id: string, language: string, signal?: AbortSignal) =>
    get<TranslationRequestResponse>(VIDEO_TRANSLATION_REQUEST_PATH, { pathParams: { id, language }, signal }),
  /** Asks how a Japanese or Simplified Chinese transcript is read; answers with where that stands. */
  requestReadings: (id: string) =>
    post<ReadingsResponse>(VIDEO_READINGS_PATH, undefined, { pathParams: { id } }),
  readings: (id: string, signal?: AbortSignal) =>
    get<ReadingsResponse>(VIDEO_READINGS_PATH, { pathParams: { id }, signal }),
};
