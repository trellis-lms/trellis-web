import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  courseScope,
  PREVIEW_API,
  PREVIEW_AUDIENCES,
  PREVIEW_CAPABILITY,
  PREVIEW_ERRORS,
  PREVIEW_RESOURCE_TYPES,
} from "@/entities/preview/preview.constants";
import type { MyCapabilities, PreviewSession, StartPreviewRequest } from "@/entities/preview/preview.types";
import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { SAFE_METHODS } from "@/shared/session/session.constants";
import { randomId } from "@/shared/lib/id";
import { guard } from "./guard";
import { PREVIEW_COURSES, type StoredCourse } from "./preview.seed";
import { json, noContent, problem, type MockGuard, type MockRoute } from "./router";

const COURSES_API = "/api/courses/:code";
const PREVIEW_TTL_MS = 2 * 60 * 60_000;
const COURSE_NOT_FOUND = "COURSE_NOT_FOUND";
const SCOPE_INVALID = "PREVIEW_SCOPE_INVALID";
const OWNER_RELATIONSHIP = "OWNER";
const NO_RELATIONSHIP = "NONE";

type StoredPreview = { session: PreviewSession; userId: string; endedAt?: number };

// In memory, like the backend's table: a reload keeps it, restarting the dev server resets it.
const previews = new Map<string, StoredPreview>();

const isAdmin = (userId: string) => userId === ACCOUNT_PREVIEW_USER_IDS.ADMIN;
const mayPreview = (userId: string, course: StoredCourse) => isAdmin(userId) || course.ownerId === userId;
const findCourse = (key: string, by: "code" | "id") => PREVIEW_COURSES.find((course) => course[by] === key);

function isStart(value: unknown): value is StartPreviewRequest {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "audience") === "string" &&
    typeof Reflect.get(value, "resourceType") === "string" &&
    typeof Reflect.get(value, "resourceId") === "string"
  );
}

/** One answer for every way a preview can be unusable, as the backend gives. */
function activeLens(id: string, userId: string): StoredPreview | undefined {
  const stored = previews.get(id);
  if (!stored || stored.userId !== userId || stored.endedAt) return undefined;
  return Date.parse(stored.session.expiresAt) > Date.now() ? stored : undefined;
}

const notActive = (path: string) =>
  problem(path, HTTP_STATUS.GONE, PREVIEW_ERRORS.NOT_ACTIVE, "This preview has ended or expired.");

/** Another user's preview answers 404, never revealing that it exists. */
function ownPreview(id: string, userId: string): StoredPreview | undefined {
  const stored = previews.get(id);
  return stored && stored.userId === userId ? stored : undefined;
}

/** Every unsafe request under the lens is refused, whichever domain's route it targets. */
export const previewLensGuard: MockGuard = (request, path) => {
  const lens = request.headers.get(HTTP_HEADERS.PREVIEW);
  if (!lens || SAFE_METHODS.includes(request.method)) return undefined;
  const auth = guard(request, path);
  if ("error" in auth) return auth.error;
  if (!activeLens(lens, auth.user.id)) return notActive(path);
  return problem(path, HTTP_STATUS.FORBIDDEN, PREVIEW_ERRORS.READ_ONLY, "A preview is read-only.");
};

export const previewRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.POST,
    pattern: PREVIEW_API.START,
    handler: async ({ request, path }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      const body: unknown = await request.json();
      if (!isStart(body) || body.resourceType !== PREVIEW_RESOURCE_TYPES.COURSE) {
        return problem(path, HTTP_STATUS.UNPROCESSABLE_ENTITY, SCOPE_INVALID, "This cannot be previewed.");
      }
      const course = findCourse(body.resourceId, "id");
      // No preview right means 404, so a course the caller cannot see is not revealed.
      if (!course || !mayPreview(auth.user.id, course)) {
        return problem(path, HTTP_STATUS.NOT_FOUND, COURSE_NOT_FOUND, "Course not found.");
      }
      if (body.audience !== PREVIEW_AUDIENCES.LEARNER) {
        return problem(path, HTTP_STATUS.CONFLICT, PREVIEW_ERRORS.NOT_ALLOWED, "Not available yet.");
      }
      const startedAt = Date.now();
      const session: PreviewSession = {
        id: randomId("").replace(/\D/g, "").slice(0, 8) || String(startedAt),
        audience: body.audience,
        contentVersion: body.contentVersion ?? "PUBLISHED",
        resourceType: body.resourceType,
        resourceId: course.id,
        startedAt: new Date(startedAt).toISOString(),
        expiresAt: new Date(startedAt + PREVIEW_TTL_MS).toISOString(),
      };
      previews.set(session.id, { session, userId: auth.user.id });
      return json(session, HTTP_STATUS.CREATED);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: PREVIEW_API.SESSION,
    handler: ({ request, path, params }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      const stored = ownPreview(params.id ?? "", auth.user.id);
      if (!stored) return problem(path, HTTP_STATUS.NOT_FOUND, COURSE_NOT_FOUND, "Preview not found.");
      // An ended or expired preview of the caller answers 410, which the UI shows as "ended".
      return activeLens(stored.session.id, auth.user.id) ? json(stored.session) : notActive(path);
    },
  },
  {
    method: HTTP_METHODS.DELETE,
    pattern: PREVIEW_API.SESSION,
    handler: ({ request, path, params }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      const stored = ownPreview(params.id ?? "", auth.user.id);
      if (!stored) return problem(path, HTTP_STATUS.NOT_FOUND, COURSE_NOT_FOUND, "Preview not found.");
      stored.endedAt ??= Date.now();
      return noContent();
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: PREVIEW_API.LEARNER_COURSE,
    handler: ({ request, path, params }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      const course = findCourse(params.code ?? "", "code");
      const lensId = request.headers.get(HTTP_HEADERS.PREVIEW);
      if (!lensId) {
        // No enrolment exists in the mock: a learner's own read finds nothing.
        return problem(path, HTTP_STATUS.NOT_FOUND, COURSE_NOT_FOUND, "Course not found.");
      }
      const lens = activeLens(lensId, auth.user.id);
      if (!lens) return notActive(path);
      const shown =
        course &&
        lens.session.resourceId === course.id &&
        (lens.session.contentVersion === "DRAFT" || course.status === "ACTIVE");
      if (!course || !shown)
        return problem(path, HTTP_STATUS.NOT_FOUND, COURSE_NOT_FOUND, "Course not found.");
      return json({
        id: course.id,
        code: course.code,
        name: course.name,
        description: course.description,
        activatedAt: course.activatedAt,
      });
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: COURSES_API,
    handler: ({ request, path, params }) => {
      const auth = guard(request, path, PERMISSIONS.NOTIFICATION_READ);
      if ("error" in auth) return auth.error;
      const course = findCourse(params.code ?? "", "code");
      if (!course) return problem(path, HTTP_STATUS.NOT_FOUND, COURSE_NOT_FOUND, "Course not found.");
      const { ownerId: _ownerId, ...view } = course;
      return json(view);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: PREVIEW_API.CAPABILITIES,
    handler: ({ request, path, query }) => {
      const auth = guard(request, path);
      if ("error" in auth) return auth.error;
      const scope = query.get("scope") ?? "";
      const course = PREVIEW_COURSES.find((candidate) => courseScope(candidate.id) === scope);
      if (!course) return problem(path, HTTP_STATUS.NOT_FOUND, COURSE_NOT_FOUND, "Scope not found.");
      const body: MyCapabilities = {
        scope,
        relationship: course.ownerId === auth.user.id ? OWNER_RELATIONSHIP : NO_RELATIONSHIP,
        permissions: mayPreview(auth.user.id, course) ? [PREVIEW_CAPABILITY] : [],
      };
      return json(body);
    },
  },
];
