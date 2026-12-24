import { AUDIT_ACTOR_TYPES, AUDIT_API, AUDIT_ERRORS } from "@/entities/audit/audit.constants";
import type {
  AuditEvent,
  AuditEventPage,
  AuditSettings,
  SecurityEvent,
  SecurityEventPage,
} from "@/entities/audit/audit.types";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { HTTP_HEADERS, HTTP_METHODS, HTTP_STATUS, PROBLEM_TYPES } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { seedAuditEvents, seedSecurityEvents } from "./audit.seed";
import { guard } from "./guard";
import { json, problem, type MockRoute } from "./router";

const DEFAULT_FIRST = 50;
const EXPORT_MAX_ROWS = 10_000;
/** The sample platform keeps records for two years. */
const SAMPLE_SETTINGS: AuditSettings = { retention: "PT17520H", purgeEnabled: false };
const CSV_HEADER =
  "id,eventId,occurredAt,actorType,actorId,action,aggregateType,aggregateId,correlationId,traceId";

let events: AuditEvent[] | undefined;
const auditEvents = () => (events ??= seedAuditEvents());
let securityEvents: SecurityEvent[] | undefined;
const securityList = () => (securityEvents ??= seedSecurityEvents());

/** Lets another mock domain write the trail its real use case writes. */
export function recordAuditEvent(
  actorId: string,
  action: string,
  aggregateType: string,
  aggregateId: string,
) {
  const list = auditEvents();
  const id = (list[0]?.id ?? 0) + 1;
  list.unshift({
    id,
    eventId: `sample-event-${id}`,
    occurredAt: new Date().toISOString(),
    actorType: AUDIT_ACTOR_TYPES.USER,
    actorId,
    action,
    aggregateType,
    aggregateId,
    correlationId: `sample-request-new-${id}`,
  });
}

const EXACT_FIELDS = [
  "actorId",
  "action",
  "aggregateType",
  "aggregateId",
  "correlationId",
  "outcome",
  "errorCode",
];

/** Exact match on every field given, `occurredFrom` included and `occurredTo` excluded. */
function matching<T extends { occurredAt: string }>(items: readonly T[], query: URLSearchParams): T[] {
  const from = query.get("occurredFrom");
  const to = query.get("occurredTo");
  return items.filter(
    (item) =>
      (!from || Date.parse(item.occurredAt) >= Date.parse(from)) &&
      (!to || Date.parse(item.occurredAt) < Date.parse(to)) &&
      EXACT_FIELDS.every((field) => !query.get(field) || Reflect.get(item, field) === query.get(field)),
  );
}

function invertedRange(path: string, query: URLSearchParams) {
  const from = query.get("occurredFrom");
  const to = query.get("occurredTo");
  if (!from || !to || Date.parse(from) < Date.parse(to)) return undefined;
  return problem(
    path,
    HTTP_STATUS.BAD_REQUEST,
    AUDIT_ERRORS.INVALID_TIME_RANGE,
    "The start must be before the end.",
    PROBLEM_TYPES.VALIDATION,
  );
}

function keysetPage<T extends { id: number | string }>(items: readonly T[], query: URLSearchParams) {
  const first = Number(query.get(CURSOR_QUERY.FIRST) ?? DEFAULT_FIRST);
  const after = query.get(CURSOR_QUERY.AFTER);
  const start = after ? items.findIndex((item) => String(item.id) === after) + 1 : 0;
  const page = items.slice(start, start + first);
  const hasNext = start + first < items.length;
  return { items: page, hasNext, nextCursor: hasNext ? String(page.at(-1)?.id) : undefined };
}

export const auditRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.GET,
    pattern: AUDIT_API.EVENTS,
    handler: ({ request, path, query }) => {
      const auth = guard(request, path, PERMISSIONS.AUDIT_READ);
      if ("error" in auth) return auth.error;
      const refused = invertedRange(path, query);
      if (refused) return refused;
      return json(keysetPage(matching(auditEvents(), query), query) satisfies AuditEventPage);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: AUDIT_API.EXPORT,
    handler: ({ request, path, query }) => {
      const auth = guard(request, path, PERMISSIONS.AUDIT_EXPORT);
      if ("error" in auth) return auth.error;
      const rows = matching(auditEvents(), query);
      if (rows.length > EXPORT_MAX_ROWS) {
        return problem(
          path,
          HTTP_STATUS.UNPROCESSABLE_ENTITY,
          AUDIT_ERRORS.EXPORT_TOO_LARGE,
          "Too many rows.",
        );
      }
      const csv = [
        CSV_HEADER,
        ...rows.map((row) =>
          [
            row.id,
            row.eventId,
            row.occurredAt,
            row.actorType,
            row.actorId,
            row.action,
            row.aggregateType,
            row.aggregateId,
            row.correlationId,
            row.traceId,
          ]
            .map((cell) => `"${cell ?? ""}"`)
            .join(","),
        ),
      ].join("\r\n");
      recordAuditEvent(auth.user.id, "platform.audit.exported", "AuditExport", "");
      return new Response(csv, { headers: { [HTTP_HEADERS.CONTENT_TYPE]: "text/csv;charset=UTF-8" } });
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: AUDIT_API.SETTINGS,
    handler: ({ request, path }) => {
      const auth = guard(request, path, PERMISSIONS.AUDIT_READ);
      return "error" in auth ? auth.error : json(SAMPLE_SETTINGS);
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: AUDIT_API.SECURITY_EVENTS,
    handler: ({ request, path, query }) => {
      const auth = guard(request, path, PERMISSIONS.AUDIT_READ);
      if ("error" in auth) return auth.error;
      const refused = invertedRange(path, query);
      if (refused) return refused;
      return json(keysetPage(matching(securityList(), query), query) satisfies SecurityEventPage);
    },
  },
];
