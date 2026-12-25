import { get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { ATTEMPT_PATHS as PATHS, ATTEMPTS_API as API } from "./examAttempts.constants";
import type {
  AnswerRequest,
  AnswerResults,
  AttemptReceipt,
  AttemptResult,
  AttemptView,
  LeaveRequest,
  LeaveState,
} from "./examAttempts.types";

/**
 * What a taker does with an attempt they already have. A student and a guest of a link follow the
 * same rules on the server and differ only in the address their attempts live under. An
 * `anonymous` taker's calls never touch a session someone may have in the same browser.
 */
export function attemptsAt(base: string, { anonymous = false }: { anonymous?: boolean } = {}) {
  return {
    attempt: (attemptId: string, signal?: AbortSignal) =>
      get<AttemptView>(base + PATHS.ATTEMPT, { pathParams: { attemptId }, anonymous, signal }),
    saveAnswers: (attemptId: string, answers: AnswerRequest[]) =>
      put<AnswerResults>(base + PATHS.ANSWERS, answers, { pathParams: { attemptId }, anonymous }),
    handIn: (attemptId: string, answers: AnswerRequest[]) =>
      post<AttemptReceipt>(base + PATHS.HAND_IN, answers, { pathParams: { attemptId }, anonymous }),
    result: (attemptId: string, signal?: AbortSignal) =>
      get<AttemptResult>(base + PATHS.RESULT, { pathParams: { attemptId }, anonymous, signal }),
    recordLeaves: (attemptId: string, leaves: LeaveRequest[]) =>
      post<LeaveState>(base + PATHS.LEAVES, leaves, { pathParams: { attemptId }, anonymous }),
  };
}
export type AttemptsClient = ReturnType<typeof attemptsAt>;

export const examAttemptsApi = {
  /** Starts a new attempt, or answers the running one. */
  start: (roundId: string, key: string) =>
    post<AttemptView>(API.START, undefined, {
      pathParams: { roundId },
      headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: key },
    }),
  ...attemptsAt(API.MINE),
};
