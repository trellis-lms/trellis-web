import { get, post } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { LIVE_CHALLENGES_API as API, LIVE_CHALLENGE_PAGE_SIZE as SIZE } from "./liveChallenge.api.constants";
import type {
  CreatedLiveChallenge,
  CreateLiveChallengeBody,
  LiveChallengeDto,
  LiveChallengePageDto,
  LiveTicket,
  MyLiveChallengeDto,
  MyLiveChallengePageDto,
} from "./liveChallenge.api.types";

const page = (classId: string, after: string | undefined, signal?: AbortSignal) => ({
  params: { classId, first: SIZE, after },
  signal,
});

export const liveChallengeApi = {
  ofClass: (classId: string, after: string | undefined, signal?: AbortSignal) =>
    get<LiveChallengePageDto>(API.CHALLENGES, page(classId, after, signal)),
  one: (id: string, signal?: AbortSignal) =>
    get<LiveChallengeDto>(API.CHALLENGE, { pathParams: { id }, signal }),
  create: (body: CreateLiveChallengeBody, key: string) =>
    post<CreatedLiveChallenge>(API.CHALLENGES, body, { headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: key } }),
  mineOfClass: (classId: string, after: string | undefined, signal?: AbortSignal) =>
    get<MyLiveChallengePageDto>(API.MINE, page(classId, after, signal)),
  mine: (id: string, signal?: AbortSignal) =>
    get<MyLiveChallengeDto>(API.MY_CHALLENGE, { pathParams: { id }, signal }),
  /** Opens one connection, once, within half a minute. */
  ticket: (id: string) => post<LiveTicket>(API.TICKETS, undefined, { pathParams: { id } }),
};
