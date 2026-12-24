import { get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { ATTEMPTS_API as API } from "./examAttempts.constants";
import type {
  AnswerRequest,
  AnswerResults,
  AttemptReceipt,
  AttemptResult,
  AttemptView,
  LeaveRequest,
  LeaveState,
} from "./examAttempts.types";

export const examAttemptsApi = {
  /** Starts a new attempt, or answers the running one. */
  start: (roundId: string, key: string) =>
    post<AttemptView>(API.START, undefined, {
      pathParams: { roundId },
      headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: key },
    }),
  attempt: (attemptId: string, signal?: AbortSignal) =>
    get<AttemptView>(API.ATTEMPT, { pathParams: { attemptId }, signal }),
  saveAnswers: (attemptId: string, answers: AnswerRequest[]) =>
    put<AnswerResults>(API.ANSWERS, answers, { pathParams: { attemptId } }),
  handIn: (attemptId: string, answers: AnswerRequest[]) =>
    post<AttemptReceipt>(API.HAND_IN, answers, { pathParams: { attemptId } }),
  result: (attemptId: string, signal?: AbortSignal) =>
    get<AttemptResult>(API.RESULT, { pathParams: { attemptId }, signal }),
  recordLeaves: (attemptId: string, leaves: LeaveRequest[]) =>
    post<LeaveState>(API.LEAVES, leaves, { pathParams: { attemptId } }),
};
