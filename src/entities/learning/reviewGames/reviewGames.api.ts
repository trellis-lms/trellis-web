import { get, put } from "@/shared/api/http";
import type { components } from "@/shared/api/generated/openapi";
import { REVIEW_GAME_API, REVIEW_GAME_PAGE_SIZE } from "./reviewGames.constants";
import type { ReviewGameDeckWire, ReviewGamePage, ReviewGameQuery } from "./reviewGames.types";

type SaveScoreBody = components["schemas"]["SaveReviewGameScoreRequest"];
type WireBest = components["schemas"]["ReviewGameBestView"];

/** The signed-in student's own released papers. */
export const reviewGamesApi = {
  list: (query: ReviewGameQuery, signal?: AbortSignal) =>
    get<ReviewGamePage>(REVIEW_GAME_API.LIST, {
      params: { page: query.page, size: REVIEW_GAME_PAGE_SIZE, q: query.q || undefined },
      signal,
    }),
  deck: (roundId: string, signal?: AbortSignal) =>
    get<ReviewGameDeckWire>(REVIEW_GAME_API.DECK, { pathParams: { roundId }, signal }),
  /** The server keeps the higher score, so sending one twice changes nothing. */
  saveScore: (roundId: string, body: SaveScoreBody) =>
    put<WireBest>(REVIEW_GAME_API.BEST, body, { pathParams: { roundId } }),
};
