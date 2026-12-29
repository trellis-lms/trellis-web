import { get, post, put } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { FEEDBACK_API } from "./feedback.constants";
import type {
  AdminFeedback,
  AdminFeedbackPage,
  FeedbackFilters,
  FeedbackReceipt,
  FeedbackState,
  SendFeedbackRequest,
} from "./feedback.types";

export const feedbackApi = {
  send: (body: SendFeedbackRequest, key: string) =>
    post<FeedbackReceipt>(FEEDBACK_API.SEND, body, { headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: key } }),

  list: (filters: FeedbackFilters, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<AdminFeedbackPage>(FEEDBACK_API.ADMIN_LIST, {
      params: { ...filters, [CURSOR_QUERY.FIRST]: first, [CURSOR_QUERY.AFTER]: after },
      signal,
    }),

  changeState: (id: string, state: FeedbackState, version: number) =>
    put<AdminFeedback>(
      FEEDBACK_API.ADMIN_STATE,
      { state },
      { pathParams: { id }, headers: { [HTTP_HEADERS.IF_MATCH]: `"${version}"` } },
    ),
};
