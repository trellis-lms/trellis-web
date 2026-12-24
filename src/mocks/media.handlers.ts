import { EXAM_IMAGE } from "@/entities/learning/examText/examText.constants";
import { MEDIA_API, MEDIA_ERROR_CODES, MEDIA_LIMITS } from "@/entities/media/media.constants";
import type { MediaUpload, MediaUploadRequest, MediaUrl, MediaView } from "@/entities/media/media.types";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { guard } from "./guard";
import { json, noContent, problem, type MockRoute } from "./router";

/** Where the mock "storage" takes the browser's PUT: same origin, so the mock fetch answers it. */
const MOCK_STORAGE = "/api/media/mock-storage/:id";
const ACCEPTED = new Set(EXAM_IMAGE.ACCEPT.split(","));
const UPLOAD_TTL_MS = 5 * 60_000;
const URL_TTL_MS = 60_000;

type Stored = { ownerId: string; contentType: string; sizeBytes: number; bytes?: Blob; url?: string };

// In memory, like a bucket that empties when the page reloads; drafts stay in the editor's own store.
const pictures = new Map<string, Stored>();
let nextId = 1;

const isUploadRequest = (value: unknown): value is MediaUploadRequest =>
  typeof value === "object" &&
  value !== null &&
  typeof Reflect.get(value, "contentType") === "string" &&
  typeof Reflect.get(value, "sizeBytes") === "number";

const notFound = (path: string) =>
  problem(path, HTTP_STATUS.NOT_FOUND, MEDIA_ERROR_CODES.NOT_FOUND, "Picture not found");

export const mediaRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.POST,
    pattern: MEDIA_API.UPLOADS,
    handler: async ({ request, path }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      if (!isUploadRequest(body) || !ACCEPTED.has(body.contentType))
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          MEDIA_ERROR_CODES.TYPE_NOT_ALLOWED,
          "Not a picture",
        );
      if (body.sizeBytes > MEDIA_LIMITS.MAX_BYTES)
        return problem(path, HTTP_STATUS.PAYLOAD_TOO_LARGE, MEDIA_ERROR_CODES.TOO_LARGE, "Too large");
      const id = String(nextId++);
      pictures.set(id, { ownerId: auth.user.id, contentType: body.contentType, sizeBytes: body.sizeBytes });
      const upload: MediaUpload = {
        id,
        uploadUrl: MOCK_STORAGE.replace(":id", id),
        headers: { [HTTP_HEADERS.CONTENT_TYPE]: body.contentType },
        expiresAt: new Date(Date.now() + UPLOAD_TTL_MS).toISOString(),
      };
      return json(upload, HTTP_STATUS.CREATED);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: MOCK_STORAGE,
    handler: async ({ request, params }) => {
      const stored = pictures.get(params.id ?? "");
      if (!stored) return new Response(null, { status: HTTP_STATUS.FORBIDDEN });
      stored.bytes = await request.blob();
      return noContent();
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: MEDIA_API.COMPLETE,
    handler: ({ request, path, params }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      const stored = pictures.get(params.id ?? "");
      if (!stored || stored.ownerId !== auth.user.id) return notFound(path);
      if (!stored.bytes)
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          MEDIA_ERROR_CODES.UPLOAD_INCOMPLETE,
          "Not uploaded",
        );
      const view: MediaView = {
        id: params.id ?? "",
        contentType: stored.contentType,
        sizeBytes: stored.bytes.size,
      };
      return json(view);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: MEDIA_API.URL,
    handler: ({ request, path, params }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      const stored = pictures.get(params.id ?? "");
      if (!stored?.bytes || stored.ownerId !== auth.user.id) return notFound(path);
      stored.url ??= URL.createObjectURL(stored.bytes);
      const link: MediaUrl = { url: stored.url, expiresAt: new Date(Date.now() + URL_TTL_MS).toISOString() };
      return json(link);
    },
  },
];
