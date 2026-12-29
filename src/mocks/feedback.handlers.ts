import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  FEEDBACK_API,
  FEEDBACK_ERRORS,
  FEEDBACK_PAGE_SIZE,
  FEEDBACK_QUERY,
} from "@/entities/feedback/feedback.constants";
import type {
  AdminFeedback,
  AdminFeedbackPage,
  FeedbackReceipt,
  FeedbackState,
  SendFeedbackRequest,
} from "@/entities/feedback/feedback.types";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { seedFeedback } from "./feedback.seed";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

let items: AdminFeedback[] | undefined;
const feedback = () => (items ??= seedFeedback());
/** Receipts by idempotency key, so a resend is replayed rather than stored again. */
const receipts = new Map<string, FeedbackReceipt>();

export const feedbackRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.POST,
    pattern: FEEDBACK_API.SEND,
    handler: async ({ request, path }) => {
      const session = guard(request, path);
      if ("error" in session) return session.error;
      const key = request.headers.get(HTTP_HEADERS.IDEMPOTENCY_KEY) ?? "";
      const replay = receipts.get(key);
      if (replay) return json(replay, HTTP_STATUS.CREATED);
      const body = (await request.json()) as SendFeedbackRequest;
      const now = new Date().toISOString();
      const id = String(feedback().length + 1);
      feedback().unshift({
        id,
        kind: body.kind,
        state: "NEW",
        message: body.message,
        pagePath: body.pagePath,
        uiLanguage: body.uiLanguage,
        version: 0,
        createdAt: now,
        updatedAt: now,
        sender: { id: session.user.id, displayName: session.user.displayName, email: session.user.email },
      });
      const receipt = { id, createdAt: now };
      receipts.set(key, receipt);
      return json(receipt, HTTP_STATUS.CREATED);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: FEEDBACK_API.ADMIN_LIST,
    handler: ({ request, path, query }) => {
      const session = guard(request, path, PERMISSIONS.FEEDBACK_MANAGE);
      if ("error" in session) return session.error;
      const text = query.get(FEEDBACK_QUERY.SEARCH)?.toLowerCase();
      const kind = query.get(FEEDBACK_QUERY.KIND);
      const state = query.get(FEEDBACK_QUERY.STATE);
      const matching = feedback().filter(
        (item) =>
          (!kind || item.kind === kind) &&
          (!state || item.state === state) &&
          (!text ||
            [item.message, item.sender.displayName, item.sender.email].some((value) =>
              value?.toLowerCase().includes(text),
            )),
      );
      const start = Number(query.get(CURSOR_QUERY.AFTER) ?? 0);
      const end = start + Number(query.get(CURSOR_QUERY.FIRST) ?? FEEDBACK_PAGE_SIZE);
      const page: AdminFeedbackPage = {
        items: matching.slice(start, end),
        hasNext: end < matching.length,
        nextCursor: end < matching.length ? String(end) : undefined,
      };
      return json(page);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: FEEDBACK_API.ADMIN_STATE,
    handler: async ({ request, path, params }) => {
      const session = guard(request, path, PERMISSIONS.FEEDBACK_MANAGE);
      if ("error" in session) return session.error;
      const item = feedback().find((candidate) => candidate.id === params.id);
      if (!item) return problem(path, HTTP_STATUS.NOT_FOUND, "NOT_FOUND", "No such feedback.");
      if (request.headers.get(HTTP_HEADERS.IF_MATCH) !== `"${item.version}"`) {
        return problem(path, HTTP_STATUS.PRECONDITION_FAILED, FEEDBACK_ERRORS.VERSION_MISMATCH, "Changed.");
      }
      const { state } = (await request.json()) as { state: FeedbackState };
      Object.assign(item, { state, version: item.version + 1, updatedAt: new Date().toISOString() });
      return json(item);
    },
  },
];
