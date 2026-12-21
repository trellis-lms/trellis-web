import { PERMISSIONS } from "@/entities/auth/auth.constants";
import {
  NOTIFICATION_API,
  NOTIFICATION_AUDIENCES,
  NOTIFICATION_BODY_MAX,
  NOTIFICATION_ERRORS,
  NOTIFICATION_QUERY,
  NOTIFICATION_SEVERITIES,
  NOTIFICATION_STATUSES,
  NOTIFICATION_TITLE_MAX,
} from "@/entities/notification/notification.constants";
import { NotificationDetailDocument } from "@/entities/notification/notification.graphql";
import type {
  NotificationContent,
  NotificationDetail,
  NotificationPage,
  NotificationListItem,
  NotificationView,
} from "@/entities/notification/notification.types";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS, PROBLEM_TYPES } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import type {
  NotificationDetailQuery,
  NotificationDetailQueryVariables,
} from "@/shared/graphql/generated/graphql";
import {
  GRAPHQL_ENDPOINT,
  GRAPHQL_ERROR_CODES,
  type GraphqlResponse,
} from "@/shared/graphql/graphql.constants";
import type { SeedUser } from "./auth.seed";
import { guard } from "./guard";
import { SEED_NOTIFICATIONS, type StoredNotification } from "./notification.seed";
import { json, problem, type MockRoute } from "./router";

const DEFAULT_FIRST = 20;
const MAX_FIRST = 100;
/** Field of the GraphQL detail query, used as the error `path`. */
const NOTIFICATION_FIELD = "notification";
const VALIDATION_FAILED = "VALIDATION_FAILED";
/** Codes of the mock's own notices; the real backend mints them (`NotificationCode`). */
const MOCK_CODE_PREFIX = "NT-MOCK-";
const MOCK_CODE_PAD = 4;

/**
 * The stored notices, mutable so the manager's writes show up in every later read. Reloading the page
 * restores the seed, like every other mock domain.
 */
let notifications: StoredNotification[] = [...SEED_NOTIFICATIONS];
let nextMockNumber = 1;
/** `Idempotency-Key` -> the answer the first publish gave; a replay returns it untouched. */
const publishReplays = new Map<string, NotificationView>();

/**
 * The backend's visibility rule (`NotificationAccess`): managers see everything; others see PUBLISHED
 * notifications for ALL, plus STAFF ones with `notification:read-staff`; authors see their own. Anything else
 * answers 404 like a missing notification, so a 403 never confirms that it exists.
 */
function visibleTo(notification: StoredNotification, user: SeedUser): boolean {
  const can = (permission: string) => user.permissions.some((granted) => granted === permission);
  if (can(PERMISSIONS.NOTIFICATION_MANAGE) || notification.authorId === user.id) return true;
  return (
    notification.status === NOTIFICATION_STATUSES.PUBLISHED &&
    (notification.audience === NOTIFICATION_AUDIENCES.ALL || can(PERMISSIONS.NOTIFICATION_READ_STAFF))
  );
}

const toListItem = (notification: StoredNotification): NotificationListItem => ({
  code: notification.code,
  title: notification.title,
  severity: notification.severity,
  audience: notification.audience,
  status: notification.status,
  createdAt: notification.createdAt,
  publishedAt: notification.publishedAt,
});

const toView = ({ authorId: _authorId, publishCount: _publishCount, ...view }: StoredNotification) => view;

const toDetail = (notification: StoredNotification): NotificationDetail => ({
  code: notification.code,
  title: notification.title,
  body: notification.body,
  severity: notification.severity,
  audience: notification.audience,
  status: notification.status,
  publishedAt: notification.publishedAt ?? null,
  stats: { publishCount: notification.publishCount, lastPublishedAt: notification.publishedAt ?? null },
});

/** Opaque to the client like the real HMAC cursor; here just the offset of the next row. */
const encodeCursor = (offset: number) => btoa(String(offset));
function decodeCursor(cursor: string | null): number {
  if (!cursor) return 0;
  const offset = Number.parseInt(atob(cursor), 10);
  return Number.isInteger(offset) && offset >= 0 ? offset : 0;
}

function firstParam(query: URLSearchParams): number {
  const value = Number.parseInt(query.get(CURSOR_QUERY.FIRST) ?? "", 10);
  return Number.isInteger(value) && value > 0 ? Math.min(value, MAX_FIRST) : DEFAULT_FIRST;
}

function findVisible(code: string | undefined, user: SeedUser): StoredNotification | undefined {
  const notification = notifications.find((candidate) => candidate.code === code);
  return notification && visibleTo(notification, user) ? notification : undefined;
}

const invalid = (path: string, detail: string) =>
  problem(path, HTTP_STATUS.BAD_REQUEST, VALIDATION_FAILED, detail, PROBLEM_TYPES.VALIDATION);

const notFound = (path: string) =>
  problem(path, HTTP_STATUS.NOT_FOUND, NOTIFICATION_ERRORS.NOT_FOUND, "Notification not found.");

const wrongStatus = (path: string, detail: string) =>
  problem(path, HTTP_STATUS.CONFLICT, NOTIFICATION_ERRORS.INVALID_TRANSITION, detail);

const isOneOf = <T extends string>(values: Record<string, T>, value: unknown): value is T =>
  typeof value === "string" && Object.values(values).some((candidate) => candidate === value);

/**
 * The backend's `NotificationContentValidator`: a title on one line, a body, both within their limits,
 * a known severity and audience. Returns the content, or the sentence the backend would answer with.
 */
function readContent(body: unknown): NotificationContent | string {
  if (typeof body !== "object" || body === null) return "A request body is required";
  const { title, body: text, severity, audience } = body as Record<string, unknown>;
  if (typeof title !== "string" || title.trim() === "") return "title is required";
  if (title.length > NOTIFICATION_TITLE_MAX)
    return `title must be at most ${NOTIFICATION_TITLE_MAX} characters`;
  if (/\p{Cc}/u.test(title)) return "title must be a single line";
  if (typeof text !== "string" || text.trim() === "") return "body is required";
  if (text.length > NOTIFICATION_BODY_MAX) return `body must be at most ${NOTIFICATION_BODY_MAX} characters`;
  if (!isOneOf(NOTIFICATION_SEVERITIES, severity)) return "severity is required";
  if (!isOneOf(NOTIFICATION_AUDIENCES, audience)) return "audience is required";
  return { title, body: text, severity, audience };
}

/** `"7"` back to 7, as the backend reads `If-Match`; undefined when it is not a version ETag. */
function expectedVersion(request: Request): number | undefined {
  const raw = request.headers.get(HTTP_HEADERS.IF_MATCH)?.replace(/^W\//, "").replaceAll('"', "");
  const version = Number.parseInt(raw ?? "", 10);
  return Number.isInteger(version) ? version : undefined;
}

function store(next: StoredNotification): NotificationView {
  notifications = notifications.map((candidate) => (candidate.code === next.code ? next : candidate));
  return toView(next);
}

function graphqlNotFound(code: string): GraphqlResponse<NotificationDetailQuery> {
  return {
    data: { notification: null },
    errors: [
      {
        message: `Notification ${code} not found`,
        path: [NOTIFICATION_FIELD],
        extensions: { code: GRAPHQL_ERROR_CODES.NOT_FOUND, errorCode: NOTIFICATION_ERRORS.NOT_FOUND },
      },
    ],
  };
}

type GraphqlRequestBody = { query?: string; variables?: Partial<NotificationDetailQueryVariables> };

export const notificationRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: NOTIFICATION_API.LIST,
    handler: ({ request, query, path }) => {
      const auth = guard(request, path, PERMISSIONS.NOTIFICATION_READ);
      if ("error" in auth) return auth.error;
      const search = query.get(NOTIFICATION_QUERY.SEARCH)?.trim().toLowerCase() ?? "";
      const audience = query.get(NOTIFICATION_QUERY.AUDIENCE);
      const matches = notifications
        .filter(
          (notification) =>
            visibleTo(notification, auth.user) &&
            (!audience || notification.audience === audience) &&
            (!search || notification.title.toLowerCase().includes(search)),
        )
        .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
      const offset = decodeCursor(query.get(CURSOR_QUERY.AFTER));
      const first = firstParam(query);
      const hasNext = offset + first < matches.length;
      const page: NotificationPage = {
        items: matches.slice(offset, offset + first).map(toListItem),
        hasNext,
        ...(hasNext ? { nextCursor: encodeCursor(offset + first) } : {}),
      };
      return json(page);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: NOTIFICATION_API.DETAIL,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.NOTIFICATION_READ);
      if ("error" in auth) return auth.error;
      const notification = findVisible(params.notificationCode, auth.user);
      if (!notification) {
        return notFound(path);
      }
      return json(toView(notification));
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: NOTIFICATION_API.LIST,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.NOTIFICATION_MANAGE);
      if ("error" in auth) return auth.error;
      const content = readContent(await request.json());
      if (typeof content === "string") return invalid(path, content);
      const now = new Date().toISOString();
      const created: StoredNotification = {
        ...content,
        code: `${MOCK_CODE_PREFIX}${String(nextMockNumber++).padStart(MOCK_CODE_PAD, "0")}`,
        status: NOTIFICATION_STATUSES.DRAFT,
        version: 1,
        createdAt: now,
        updatedAt: now,
        authorId: auth.user.id,
        publishCount: 0,
      };
      notifications = [created, ...notifications];
      return json(toView(created), HTTP_STATUS.CREATED);
    },
  },
  {
    method: HTTP_METHODS.PUT,
    pattern: NOTIFICATION_API.DETAIL,
    handler: async ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.NOTIFICATION_MANAGE);
      if ("error" in auth) return auth.error;
      const version = expectedVersion(request);
      if (version === undefined) {
        return problem(
          path,
          HTTP_STATUS.BAD_REQUEST,
          NOTIFICATION_ERRORS.INVALID_PRECONDITION,
          "If-Match must be an ETag returned by this API",
          PROBLEM_TYPES.VALIDATION,
        );
      }
      const current = findVisible(params.notificationCode, auth.user);
      if (!current) return notFound(path);
      if (current.version !== version) {
        return problem(
          path,
          HTTP_STATUS.PRECONDITION_FAILED,
          NOTIFICATION_ERRORS.VERSION_MISMATCH,
          "Notification was changed by someone else",
        );
      }
      const content = readContent(await request.json());
      if (typeof content === "string") return invalid(path, content);
      // Drafts and published notices can be edited; an archived one is frozen until it is published again.
      if (current.status === NOTIFICATION_STATUSES.ARCHIVED) {
        return wrongStatus(path, "An archived notification cannot be edited");
      }
      return json(
        store({ ...current, ...content, version: current.version + 1, updatedAt: new Date().toISOString() }),
      );
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: NOTIFICATION_API.PUBLISH,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.NOTIFICATION_MANAGE);
      if ("error" in auth) return auth.error;
      const key = request.headers.get(HTTP_HEADERS.IDEMPOTENCY_KEY);
      const replay = key ? publishReplays.get(key) : undefined;
      if (replay) return json(replay);
      const current = findVisible(params.notificationCode, auth.user);
      if (!current) return notFound(path);
      if (current.status === NOTIFICATION_STATUSES.PUBLISHED) {
        return wrongStatus(path, "The notification is already published");
      }
      const now = new Date().toISOString();
      const { archivedAt: _archivedAt, ...rest } = current;
      const published = store({
        ...rest,
        status: NOTIFICATION_STATUSES.PUBLISHED,
        version: current.version + 1,
        publishCount: current.publishCount + 1,
        publishedAt: now,
        updatedAt: now,
      });
      if (key) publishReplays.set(key, published);
      return json(published);
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: NOTIFICATION_API.ARCHIVE,
    handler: ({ request, params, path }) => {
      const auth = guard(request, path, PERMISSIONS.NOTIFICATION_MANAGE);
      if ("error" in auth) return auth.error;
      const current = findVisible(params.notificationCode, auth.user);
      if (!current) return notFound(path);
      if (current.status !== NOTIFICATION_STATUSES.PUBLISHED) {
        return wrongStatus(path, "Only a published notification can be archived");
      }
      const now = new Date().toISOString();
      return json(
        store({
          ...current,
          status: NOTIFICATION_STATUSES.ARCHIVED,
          version: current.version + 1,
          archivedAt: now,
          updatedAt: now,
        }),
      );
    },
  },
  {
    // The mock GraphQL endpoint knows the notification detail document only; that is all the UI sends.
    method: HTTP_METHODS.POST,
    pattern: GRAPHQL_ENDPOINT,
    handler: async ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.NOTIFICATION_READ);
      if ("error" in auth) return auth.error;
      const body = (await request.json()) as GraphqlRequestBody;
      if (body.query !== NotificationDetailDocument.toString()) {
        return json({
          errors: [
            { message: "Unknown operation (mock)", extensions: { code: GRAPHQL_ERROR_CODES.BAD_REQUEST } },
          ],
        });
      }
      const code = String(body.variables?.code ?? "");
      const notification = findVisible(code, auth.user);
      const response: GraphqlResponse<NotificationDetailQuery> = notification
        ? { data: { notification: toDetail(notification) } }
        : graphqlNotFound(code);
      return json(response);
    },
  },
];
