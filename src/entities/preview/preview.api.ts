import { del, get, post } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { PREVIEW_API } from "./preview.constants";
import type { MyCapabilities, PreviewCourse, PreviewSession, StartPreviewRequest } from "./preview.types";

export const previewApi = {
  start: (body: StartPreviewRequest, idempotencyKey: string) =>
    post<PreviewSession>(PREVIEW_API.START, body, {
      headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: idempotencyKey },
    }),
  // The session itself is read as its owner, so it never carries the lens header.
  get: (id: string, signal?: AbortSignal) =>
    get<PreviewSession>(PREVIEW_API.SESSION, { pathParams: { id }, signal }),
  end: (id: string) => del<undefined>(PREVIEW_API.SESSION, { pathParams: { id } }),
  /** The one call that runs under the lens: what the learner would see of this course. */
  learnerCourse: (previewId: string, code: string, signal?: AbortSignal) =>
    get<PreviewCourse>(PREVIEW_API.LEARNER_COURSE, { pathParams: { code }, previewId, signal }),
  capabilities: (scope: string, signal?: AbortSignal) =>
    get<MyCapabilities>(PREVIEW_API.CAPABILITIES, { params: { scope }, signal }),
};
