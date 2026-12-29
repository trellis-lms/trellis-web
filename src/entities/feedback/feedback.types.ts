import type { components } from "@/shared/api/generated/openapi";

export type SendFeedbackRequest = components["schemas"]["SendFeedbackRequest"];
export type FeedbackReceipt = components["schemas"]["FeedbackReceiptView"];
export type AdminFeedback = components["schemas"]["AdminFeedbackView"];
export type AdminFeedbackPage = components["schemas"]["AdminFeedbackPage"];
export type FeedbackKind = SendFeedbackRequest["kind"];
export type FeedbackState = AdminFeedback["state"];

export type FeedbackFilters = {
  q?: string;
  kind?: FeedbackKind;
  state?: FeedbackState;
};
