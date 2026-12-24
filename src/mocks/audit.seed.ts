import { AUDIT_ACTOR_TYPES, AUDIT_AGGREGATE_MAINTENANCE } from "@/entities/audit/audit.constants";
import type { AuditEvent, SecurityEvent } from "@/entities/audit/audit.types";
import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";

const HOUR_MS = 3_600_000;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR_MS).toISOString();

/** The signed-in sample admin, sample directory accounts, and one the directory no longer knows. */
const ADMIN = ACCOUNT_PREVIEW_USER_IDS.ADMIN;
const MEMBER = "2";
const STAFF = "3";
const TEACHER = "7";
const GONE = "9999";

type Sample = [actor: string, action: string, type: string, target: string | undefined];
const SAMPLES: readonly Sample[] = [
  [ADMIN, "maintenance.disabled", AUDIT_AGGREGATE_MAINTENANCE, "1"],
  [ADMIN, "maintenance.enabled", AUDIT_AGGREGATE_MAINTENANCE, "1"],
  [ADMIN, "identity.user.suspended", "User", "5"],
  [TEACHER, "class.created", "TeachingClass", "class-101"],
  [TEACHER, "exam-round.opened", "ExamRound", "round-7"],
  [STAFF, "notification.published", "Notification", "welcome"],
  [ADMIN, "platform.role-grant.granted", "RoleGrant", "12"],
  [MEMBER, "identity.login", "Identity", "session-44"],
  [GONE, "question-set.revised", "QuestionSet", "set-3"],
  [ADMIN, "identity.sessions.revoked", "User", MEMBER],
  [ADMIN, "caption-source.policy-updated", "CaptionSourcePolicy", "1"],
  [STAFF, "something.not-yet-known", "SomethingNew", "1"],
];

const ROUNDS_OF_SAMPLES = 3;

export function seedAuditEvents(): AuditEvent[] {
  const total = SAMPLES.length * ROUNDS_OF_SAMPLES;
  return Array.from({ length: total }, (_, index) => {
    const [actorId, action, aggregateType, aggregateId] = SAMPLES[index % SAMPLES.length] as Sample;
    const id = total - index;
    return {
      id,
      eventId: `sample-event-${id}`,
      occurredAt: hoursAgo(index * 5 + 1),
      actorType: AUDIT_ACTOR_TYPES.USER,
      actorId,
      action,
      aggregateType,
      aggregateId,
      correlationId: `sample-request-${Math.floor(index / 2)}`,
      traceId: `sample-trace-${id}`,
    };
  });
}

type SecuritySample = [
  actorType: string,
  actor: string,
  action: string,
  outcome: string,
  error: string | undefined,
];
const SECURITY_SAMPLES: readonly SecuritySample[] = [
  [AUDIT_ACTOR_TYPES.USER, ADMIN, "LOGIN", "SUCCESS", undefined],
  [AUDIT_ACTOR_TYPES.ANONYMOUS, "anonymous", "LOGIN", "REJECTED", "INVALID_CREDENTIALS"],
  [AUDIT_ACTOR_TYPES.USER, MEMBER, "COURSE_ACCESS", "REJECTED", "ACCESS_DENIED"],
  [AUDIT_ACTOR_TYPES.USER, TEACHER, "REFRESH", "SUCCESS", undefined],
  [AUDIT_ACTOR_TYPES.SYSTEM, "system", "REFRESH_REPLAY", "ERROR", "REFRESH_TOKEN_INVALID"],
  [AUDIT_ACTOR_TYPES.USER, STAFF, "LOGOUT", "SUCCESS", undefined],
];

export function seedSecurityEvents(): SecurityEvent[] {
  const total = SECURITY_SAMPLES.length * ROUNDS_OF_SAMPLES * 2;
  return Array.from({ length: total }, (_, index) => {
    const [actorType, actorId, action, outcome, errorCode] = SECURITY_SAMPLES[
      index % SECURITY_SAMPLES.length
    ] as SecuritySample;
    return {
      id: String(total - index),
      occurredAt: hoursAgo(index * 3 + 1),
      actorType,
      actorId,
      action,
      outcome,
      errorCode,
      correlationId: `sample-request-${Math.floor(index / 2)}`,
    };
  });
}
