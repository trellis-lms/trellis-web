import { get, post } from "@/shared/api/http";
import { REVIEW_GAME_API, REVIEW_GAME_PAGE_SIZE } from "./reviewGames.constants";
import type {
  ReviewCheck,
  ReviewCheckBody,
  ReviewGameDeckWire,
  ReviewGamePage,
  ReviewGameQuery,
  ReviewRun,
  ReviewRunBody,
} from "./reviewGames.types";

/** The signed-in student's own released papers. */
export const reviewGamesApi = {
  list: (query: ReviewGameQuery, signal?: AbortSignal) =>
    get<ReviewGamePage>(REVIEW_GAME_API.LIST, {
      params: { page: query.page, size: REVIEW_GAME_PAGE_SIZE, q: query.q || undefined },
      signal,
    }),
  deck: (roundId: string, signal?: AbortSignal) =>
    get<ReviewGameDeckWire>(REVIEW_GAME_API.DECK, { pathParams: { roundId }, signal }),
  /** How one answer would be marked; nothing is stored. An empty body reveals the key for a card. */
  check: (roundId: string, questionId: string, body: ReviewCheckBody, signal?: AbortSignal) =>
    post<ReviewCheck>(REVIEW_GAME_API.CHECK, body, { pathParams: { roundId, questionId }, signal }),
  /** The server marks and scores the run; one sent again keeps its first score. */
  saveRun: (roundId: string, body: ReviewRunBody, signal?: AbortSignal) =>
    post<ReviewRun>(REVIEW_GAME_API.RUNS, body, { pathParams: { roundId }, signal }),
};
