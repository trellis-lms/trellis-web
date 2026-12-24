import type { components, operations } from "@/shared/api/generated/openapi";
import type { AUDIT_TABS } from "./audit.constants";

export type AuditEvent = components["schemas"]["AuditEventView"];
export type AuditEventPage = components["schemas"]["AuditEventPage"];
export type SecurityEvent = components["schemas"]["SecurityEventView"];
export type SecurityEventPage = components["schemas"]["SecurityEventPage"];
export type AuditSettings = components["schemas"]["AuditSettingsView"];

export type AuditEventQuery = Omit<
  NonNullable<operations["search"]["parameters"]["query"]>,
  "first" | "after"
>;
export type SecurityEventQuery = Omit<
  NonNullable<operations["searchSecurityEvents"]["parameters"]["query"]>,
  "first" | "after"
>;
export type SecurityAction = NonNullable<SecurityEventQuery["action"]>;
export type SecurityOutcome = NonNullable<SecurityEventQuery["outcome"]>;

export type AuditTab = (typeof AUDIT_TABS)[keyof typeof AUDIT_TABS];

/** What the URL of the screen holds. Dates are calendar days in the viewer's zone, both included. */
export type AuditSearch = {
  tab: AuditTab;
  actor?: string;
  action?: string;
  type?: string;
  id?: string;
  correlation?: string;
  outcome?: SecurityOutcome;
  error?: string;
  from?: string;
  to?: string;
};
