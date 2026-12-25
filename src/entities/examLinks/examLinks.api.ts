import { attemptsAt } from "@/entities/examAttempts/examAttempts.api";
import type { AttemptView } from "@/entities/examAttempts/examAttempts.types";
import type { MediaLinks } from "@/entities/media/media.queries";
import { ApiError } from "@/shared/api/apiError";
import { del, get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS, HTTP_STATUS } from "@/shared/constants/http";
import { EXAM_LINKS_API as API } from "./examLinks.constants";
import type { ExamLink, GuestDetails, RoundLink } from "./examLinks.types";

const idempotency = (key: string) => ({ [HTTP_HEADERS.IDEMPOTENCY_KEY]: key });

export const examLinksApi = {
  /** Null when the round never had a link. */
  roundLink: async (id: string, signal?: AbortSignal): Promise<RoundLink | null> => {
    try {
      return await get<RoundLink>(API.ROUND_LINK, { pathParams: { id }, signal });
    } catch (error) {
      if (ApiError.is(error) && error.status === HTTP_STATUS.NOT_FOUND) return null;
      throw error;
    }
  },
  switchLink: (id: string, enabled: boolean) =>
    put<RoundLink>(API.ROUND_LINK, { enabled }, { pathParams: { id } }),
  replaceLink: (id: string, key: string) =>
    post<RoundLink>(API.REPLACE, undefined, { pathParams: { id }, headers: idempotency(key) }),

  link: (code: string, signal?: AbortSignal) => get<ExamLink>(API.LINK, { pathParams: { code }, signal }),
  start: (code: string, key: string) =>
    post<AttemptView>(API.START, undefined, { pathParams: { code }, headers: idempotency(key) }),

  // A guest is known by the web host's cookie, never by a session.
  guestLink: (code: string, signal?: AbortSignal) =>
    get<ExamLink>(API.GUEST_LINK, { pathParams: { code }, anonymous: true, signal }),
  createGuest: (code: string, details: GuestDetails) =>
    post<unknown>(API.GUESTS, details, { pathParams: { code }, anonymous: true }),
  forgetGuest: (code: string) => del<unknown>(API.GUEST_KEY, { pathParams: { code }, anonymous: true }),
  /** Safe to repeat: a guest has one running attempt, and a second start answers it. */
  startAsGuest: (code: string) =>
    post<AttemptView>(API.GUEST_START, undefined, { pathParams: { code }, anonymous: true }),
};

const guestAttemptsPath = (code: string) => `/api/guest/exam-links/${encodeURIComponent(code)}/attempts`;
export const guestAttemptsOf = (code: string) => attemptsAt(guestAttemptsPath(code), { anonymous: true });
export const guestPictureLinksOf =
  (code: string, attemptId: string): MediaLinks =>
  (mediaId, signal) =>
    get(`${guestAttemptsPath(code)}/:attemptId/pictures/:mediaId`, {
      pathParams: { attemptId, mediaId },
      anonymous: true,
      signal,
    });
