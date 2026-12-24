import { get } from "@/shared/api/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { AUDIT_API } from "./audit.constants";
import type {
  AuditEventPage,
  AuditEventQuery,
  AuditSettings,
  SecurityEventPage,
  SecurityEventQuery,
} from "./audit.types";

const paging = (first: number, after: string | undefined) => ({
  [CURSOR_QUERY.FIRST]: first,
  [CURSOR_QUERY.AFTER]: after,
});

export const auditApi = {
  events: (query: AuditEventQuery, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<AuditEventPage>(AUDIT_API.EVENTS, { params: { ...query, ...paging(first, after) }, signal }),

  securityEvents: (
    query: SecurityEventQuery,
    first: number,
    after: string | undefined,
    signal?: AbortSignal,
  ) =>
    get<SecurityEventPage>(AUDIT_API.SECURITY_EVENTS, {
      params: { ...query, ...paging(first, after) },
      signal,
    }),

  settings: (signal?: AbortSignal) => get<AuditSettings>(AUDIT_API.SETTINGS, { signal }),

  export: (query: AuditEventQuery) => get<Blob>(AUDIT_API.EXPORT, { params: query, asBlob: true }),
};
