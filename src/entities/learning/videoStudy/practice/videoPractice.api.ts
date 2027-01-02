import { get, post } from "@/shared/api/http";
import type { components } from "@/shared/api/generated/openapi";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { VIDEO_PRACTICE_ANSWERS_PATH, VIDEO_STUDY_ME_PATH } from "../videoStudy.api";
import type { PracticeAnswerBody, PracticeAnswerResponse } from "../videoStudy.api";
import { toPracticeEntry, type PracticeEntry, type WirePracticeEntry } from "./videoPractice.mappers";

/** A page or a list of answers, with each result read as scored or self-rated. */
const readEntries = <T extends { items: WirePracticeEntry[] }>(response: T) => ({
  ...response,
  items: response.items.map(toPracticeEntry),
});

export type WirePracticeHistoryPage = components["schemas"]["PracticeHistoryPage"];
export type WireLatestPractice = components["schemas"]["LatestPracticeView"];
export type PracticeKind = WirePracticeEntry["kind"];
export type { PracticeEntry };

export const VIDEO_PRACTICE_PATHS = {
  HISTORY: `${VIDEO_STUDY_ME_PATH}/practice`,
  LATEST: `${VIDEO_STUDY_ME_PATH}/videos/:videoId/practice/latest`,
} as const;

/** The learner's own answered exercises, as the backend keeps them. */
export const videoPracticeHistoryApi = {
  /**
   * One answer, sent with its own `Idempotency-Key` so a resend (a retry, or the flush when the
   * page is left) is stored once. `keepalive` lets the request finish while the page closes.
   */
  record: (
    body: PracticeAnswerBody,
    idempotencyKey: string,
    { keepalive, signal }: { keepalive?: boolean; signal?: AbortSignal } = {},
  ) =>
    post<PracticeAnswerResponse>(VIDEO_PRACTICE_ANSWERS_PATH, body, {
      headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: idempotencyKey },
      keepalive,
      signal,
    }),
  /** Newest first; `videoId` and `kind` narrow it. */
  history: async (
    query: { videoId?: string; kind?: PracticeKind; first: number; after?: string },
    signal?: AbortSignal,
  ) =>
    readEntries(
      await get<WirePracticeHistoryPage>(VIDEO_PRACTICE_PATHS.HISTORY, {
        params: {
          videoId: query.videoId,
          kind: query.kind,
          [CURSOR_QUERY.FIRST]: query.first,
          [CURSOR_QUERY.AFTER]: query.after,
        },
        signal,
      }),
    ),
  /** The newest answer of each exercise kind and segment of one video. */
  latest: async (videoId: string, signal?: AbortSignal) =>
    readEntries(
      await get<WireLatestPractice>(VIDEO_PRACTICE_PATHS.LATEST, { pathParams: { videoId }, signal }),
    ),
};
