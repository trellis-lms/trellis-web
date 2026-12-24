import { AUDIT_ACTOR_TYPES, AUDIT_AGGREGATE_USER } from "@/entities/audit/audit.constants";
import type { AuditEvent, SecurityEvent } from "@/entities/audit/audit.types";

/** One line of either tab, so both share the table and the detail dialog. */
export type AuditRow = {
  key: string;
  occurredAt: string;
  actorType: string;
  actorId: string;
  action: string;
  correlationId: string;
  /** Business events only. */
  targetType?: string;
  targetId?: string;
  traceId?: string;
  eventId?: string;
  /** Security events only. */
  outcome?: string;
  errorCode?: string;
};

export const toAuditRow = (event: AuditEvent): AuditRow => ({
  key: String(event.id),
  occurredAt: event.occurredAt,
  actorType: event.actorType,
  actorId: event.actorId,
  action: event.action,
  correlationId: event.correlationId,
  targetType: event.aggregateType,
  targetId: event.aggregateId,
  traceId: event.traceId,
  eventId: event.eventId,
});

export const toSecurityRow = (event: SecurityEvent): AuditRow => ({
  key: event.id,
  occurredAt: event.occurredAt,
  actorType: event.actorType,
  actorId: event.actorId,
  action: event.action,
  correlationId: event.correlationId,
  outcome: event.outcome,
  errorCode: event.errorCode,
});

/** Only people and service accounts have an entry in the user directory. */
export const hasAccount = (actorType: string) =>
  actorType === AUDIT_ACTOR_TYPES.USER || actorType === AUDIT_ACTOR_TYPES.SERVICE;

export const accountIdsOf = (rows: readonly AuditRow[]) =>
  rows.flatMap((row) => [
    ...(hasAccount(row.actorType) ? [row.actorId] : []),
    ...(row.targetType === AUDIT_AGGREGATE_USER && row.targetId ? [row.targetId] : []),
  ]);
