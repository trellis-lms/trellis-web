import { post } from "@/shared/api/http";
import type { components } from "@/shared/api/generated/openapi";

export type WordMeaning = components["schemas"]["WordMeaningView"];
export type WordMeaningBody = components["schemas"]["LookUpWordMeaningRequest"];

export const VIDEO_WORD_MEANINGS_PATH = "/api/video-word-meanings";

/** No provider is set up to explain words, which trying again does not change. */
export const WORD_MEANING_UNAVAILABLE_CODE = "VIDEO_WORD_MEANING_UNAVAILABLE";

export const wordMeaningApi = {
  lookUp: (body: WordMeaningBody, signal?: AbortSignal) =>
    post<WordMeaning>(VIDEO_WORD_MEANINGS_PATH, body, { signal }),
};
