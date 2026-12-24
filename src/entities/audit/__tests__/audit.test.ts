import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PERMISSIONS, type Permission } from "@/entities/auth/auth.constants";
import { LOCALES } from "@/i18n/routing";
import { ApiError } from "@/shared/api/apiError";
import { getApiErrorMessage } from "@/shared/api/errors";
import { ADMIN_ROUTES } from "@/shared/constants/routes/admin.routes";
import { HTTP_STATUS } from "@/shared/constants/http";
import { APP_AREAS } from "@/shared/navigation/appAreas";
import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import { visibleGroups } from "@/shared/navigation/appAreas.utils";
import {
  AUDIT_ACTION_KEYS,
  AUDIT_AGGREGATE_KEYS,
  AUDIT_ERROR_MESSAGES,
  AUDIT_ERRORS,
  AUDIT_TABS,
  SECURITY_ACTIONS,
} from "../audit.constants";
import type { AuditSearch } from "../audit.types";
import {
  auditActionKey,
  auditAggregateKey,
  nextAuditCursor,
  parseAuditSearch,
  parseRetention,
  toAuditEventQuery,
  toAuditSearchString,
  toSecurityEventQuery,
} from "../audit.utils";

const roundTrip = (search: AuditSearch) => parseAuditSearch(new URLSearchParams(toAuditSearchString(search)));

describe("audit filters in the URL", () => {
  it("restores every filter of both tabs", () => {
    const activity: AuditSearch = {
      tab: AUDIT_TABS.ACTIVITY,
      actor: "account 1",
      action: "class.created",
      type: "TeachingClass",
      id: "class&1",
      correlation: "request-1",
      from: "2026-12-01",
      to: "2026-12-31",
    };
    const security: AuditSearch = {
      tab: AUDIT_TABS.SECURITY,
      action: "LOGIN",
      outcome: "REJECTED",
      error: "INVALID_CREDENTIALS",
    };

    expect(roundTrip(activity)).toEqual(activity);
    expect(roundTrip(security)).toEqual(security);
  });

  it("drops values that would break the query", () => {
    const search = parseAuditSearch(
      new URLSearchParams("tab=other&from=2026-02-30&to=soon&outcome=MAYBE&action=NOPE"),
    );

    expect(search.tab).toBe(AUDIT_TABS.ACTIVITY);
    expect(search.from).toBeUndefined();
    expect(search.to).toBeUndefined();
    expect(search.outcome).toBeUndefined();
    expect(toSecurityEventQuery(search).action).toBeUndefined();
  });

  it("includes the whole last day of the range", () => {
    const query = toAuditEventQuery({ tab: AUDIT_TABS.ACTIVITY, from: "2026-12-31", to: "2026-12-31" });
    const span = Date.parse(query.occurredTo ?? "") - Date.parse(query.occurredFrom ?? "");

    expect(span).toBe(24 * 60 * 60 * 1000);
  });
});

describe("audit paging", () => {
  it("asks for the next cursor only while the server says there is one", () => {
    expect(nextAuditCursor({ hasNext: true, nextCursor: "41" })).toBe("41");
    expect(nextAuditCursor({ hasNext: false, nextCursor: "41" })).toBeUndefined();
  });
});

describe("export failures", () => {
  const messageFor = (status: number, code: string) =>
    getApiErrorMessage(new ApiError("refused", status, { code }), (key) => key, {
      codeMessages: AUDIT_ERROR_MESSAGES,
    });

  it("tells a too large export apart from too many requests", () => {
    const tooLarge = messageFor(HTTP_STATUS.UNPROCESSABLE_ENTITY, AUDIT_ERRORS.EXPORT_TOO_LARGE);
    const limited = messageFor(HTTP_STATUS.TOO_MANY_REQUESTS, AUDIT_ERRORS.RATE_LIMITED);

    expect(tooLarge).toBe("adminAccess.auditLog.errors.exportTooLarge");
    expect(limited).toBe("adminAccess.auditLog.errors.exportRateLimited");
  });
});

describe("audit labels", () => {
  it("leaves an unknown code to the neutral fallback", () => {
    expect(auditActionKey("something.new")).toBeUndefined();
    expect(auditActionKey("toString")).toBeUndefined();
    expect(auditAggregateKey("SomethingNew")).toBeUndefined();
  });

  it.each(LOCALES)("%s has a label for every known code", (locale) => {
    const messages = (
      JSON.parse(
        readFileSync(join(process.cwd(), "src/i18n/messages", locale, "adminAccess.json"), "utf8"),
      ) as { auditLog: Record<"actions" | "types" | "securityActions", Record<string, string>> }
    ).auditLog;
    const missing = [
      ...Object.values(AUDIT_ACTION_KEYS).filter((key) => !messages.actions[key]),
      ...Object.values(AUDIT_AGGREGATE_KEYS).filter((key) => !messages.types[key]),
      ...Object.values(SECURITY_ACTIONS).filter((key) => !messages.securityActions[key]),
    ];

    expect(missing).toEqual([]);
  });
});

describe("retention", () => {
  it("reads the backend's ISO duration", () => {
    expect(parseRetention("PT2160H")).toEqual({ unit: "days", count: 90 });
    expect(parseRetention("PT90M")).toEqual({ unit: "hours", count: 2 });
    expect(parseRetention(undefined)).toBeUndefined();
  });
});

describe("audit navigation", () => {
  const offersAudit = (held: Permission) => {
    const admin = APP_AREAS.find((area) => area.id === AREA_IDS.ADMIN);
    const context = { can: (permission: Permission) => permission === held, isFixtureMode: false };
    return (admin ? visibleGroups(admin, context) : []).some((group) =>
      group.items.some((item) => item.href === ADMIN_ROUTES.audit),
    );
  };

  it("is offered only with the audit permission", () => {
    expect(offersAudit(PERMISSIONS.AUDIT_READ)).toBe(true);
    expect(offersAudit(PERMISSIONS.USER_READ)).toBe(false);
  });
});
