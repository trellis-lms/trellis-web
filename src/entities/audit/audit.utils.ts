import { isDateOnly, localWallClockToUtc } from "@/shared/lib/wallClock";
import {
  AUDIT_ACTION_KEYS,
  AUDIT_AGGREGATE_KEYS,
  AUDIT_QUERY,
  AUDIT_TABS,
  SECURITY_ACTIONS,
  SECURITY_OUTCOMES,
} from "./audit.constants";
import type {
  AuditEventQuery,
  AuditSearch,
  SecurityAction,
  SecurityEventQuery,
  SecurityOutcome,
} from "./audit.types";

const isKeyOf = <T extends object>(table: T, value: string): value is Extract<keyof T, string> =>
  Object.prototype.hasOwnProperty.call(table, value);

export const auditActionKey = (action: string) =>
  isKeyOf(AUDIT_ACTION_KEYS, action) ? AUDIT_ACTION_KEYS[action] : undefined;

export const auditAggregateKey = (type: string) =>
  isKeyOf(AUDIT_AGGREGATE_KEYS, type) ? AUDIT_AGGREGATE_KEYS[type] : undefined;

export const parseSecurityAction = (value: string | undefined): SecurityAction | undefined =>
  value && isKeyOf(SECURITY_ACTIONS, value) ? SECURITY_ACTIONS[value] : undefined;

export const parseSecurityOutcome = (value: string | undefined): SecurityOutcome | undefined =>
  value && isKeyOf(SECURITY_OUTCOMES, value) ? SECURITY_OUTCOMES[value] : undefined;

/** A real calendar day, so a hand-edited URL cannot make the date maths throw. */
function parseDay(value: string | undefined): string | undefined {
  if (!value || !isDateOnly(value)) return undefined;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : undefined;
}

export function parseAuditSearch(params: URLSearchParams): AuditSearch {
  const read = (name: string) => params.get(name)?.trim() || undefined;
  return {
    tab: read(AUDIT_QUERY.TAB) === AUDIT_TABS.SECURITY ? AUDIT_TABS.SECURITY : AUDIT_TABS.ACTIVITY,
    actor: read(AUDIT_QUERY.ACTOR),
    action: read(AUDIT_QUERY.ACTION),
    type: read(AUDIT_QUERY.TYPE),
    id: read(AUDIT_QUERY.ID),
    correlation: read(AUDIT_QUERY.CORRELATION),
    outcome: parseSecurityOutcome(read(AUDIT_QUERY.OUTCOME)),
    error: read(AUDIT_QUERY.ERROR),
    from: parseDay(read(AUDIT_QUERY.FROM)),
    to: parseDay(read(AUDIT_QUERY.TO)),
  };
}

/** The query string of a search, without the leading `?`; the default tab is left out. */
export function toAuditSearchString(search: AuditSearch): string {
  const params = new URLSearchParams();
  const entries: [string, string | undefined][] = [
    [AUDIT_QUERY.TAB, search.tab === AUDIT_TABS.ACTIVITY ? undefined : search.tab],
    [AUDIT_QUERY.ACTOR, search.actor],
    [AUDIT_QUERY.ACTION, search.action],
    [AUDIT_QUERY.TYPE, search.type],
    [AUDIT_QUERY.ID, search.id],
    [AUDIT_QUERY.CORRELATION, search.correlation],
    [AUDIT_QUERY.OUTCOME, search.outcome],
    [AUDIT_QUERY.ERROR, search.error],
    [AUDIT_QUERY.FROM, search.from],
    [AUDIT_QUERY.TO, search.to],
  ];
  for (const [name, value] of entries) if (value) params.set(name, value);
  return params.toString();
}

/** Each tab has its own actions and fields, so only what both understand survives a switch. */
export function switchAuditTab(search: AuditSearch, tab: AuditSearch["tab"]): AuditSearch {
  const { actor, correlation, from, to } = search;
  return { tab, actor, correlation, from, to };
}

export function isAuditSearchFiltered(search: AuditSearch): boolean {
  const { tab: _tab, ...filters } = search;
  return Object.values(filters).some(Boolean);
}

const startOfDay = (day: string) => localWallClockToUtc(`${day}T00:00`);

/** The backend excludes `occurredTo`, so the last chosen day ends where the next one starts. */
function startOfNextDay(day: string) {
  const next = new Date(`${day}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return startOfDay(next.toISOString().slice(0, day.length));
}

const occurredRange = ({ from, to }: AuditSearch) => ({
  occurredFrom: from ? startOfDay(from) : undefined,
  occurredTo: to ? startOfNextDay(to) : undefined,
});

export function toAuditEventQuery(search: AuditSearch): AuditEventQuery {
  return {
    actorId: search.actor,
    action: search.action,
    aggregateType: search.type,
    aggregateId: search.id,
    correlationId: search.correlation,
    ...occurredRange(search),
  };
}

export function toSecurityEventQuery(search: AuditSearch): SecurityEventQuery {
  return {
    actorId: search.actor,
    action: parseSecurityAction(search.action),
    outcome: search.outcome,
    errorCode: search.error,
    correlationId: search.correlation,
    ...occurredRange(search),
  };
}

export const nextAuditCursor = (page: { hasNext: boolean; nextCursor?: string }) =>
  page.hasNext ? page.nextCursor : undefined;

const ISO_DURATION = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:[\d.]+S)?)?$/;
const HOURS_PER_DAY = 24;
const MINUTES_PER_HOUR = 60;

/**
 * Whole days (or, under a day, hours) of the backend's retention, which arrives as an ISO-8601
 * duration such as `PT2160H`. Undefined when there is none or it cannot be read.
 */
export function parseRetention(value: string | undefined) {
  const match = value ? ISO_DURATION.exec(value) : null;
  if (!match) return undefined;
  const [, days = "0", hours = "0", minutes = "0"] = match;
  const totalHours = Number(days) * HOURS_PER_DAY + Number(hours) + Number(minutes) / MINUTES_PER_HOUR;
  if (totalHours <= 0) return undefined;
  return totalHours >= HOURS_PER_DAY
    ? { unit: "days" as const, count: Math.floor(totalHours / HOURS_PER_DAY) }
    : { unit: "hours" as const, count: Math.ceil(totalHours) };
}
