import type { components, operations } from "@/shared/api/generated/openapi";

/** The directory rows and the detail, exactly as the REST contract defines them (generated). */
export type AdminUserSummary = components["schemas"]["AdminUserView"];
export type AdminUserDetail = components["schemas"]["AdminUserDetailView"];
export type AdminUserSession = components["schemas"]["AdminUserSessionView"];
export type AdminUserPage = components["schemas"]["AdminUserPage"];
export type AdminUserSessionPage = components["schemas"]["AdminUserSessionPage"];
export type RevokedSessions = components["schemas"]["RevokedSessionsView"];
export type UserAdminReasonRequest = components["schemas"]["UserAdminReasonRequest"];

export type AdminUserStatus = AdminUserDetail["status"];
export type AdminUserType = AdminUserDetail["type"];
export type SessionEndReason = NonNullable<AdminUserSession["endReason"]>;

type ListQuery = NonNullable<operations["list_1"]["parameters"]["query"]>;

/** The directory filters; the cursor is managed by the infinite query and is not part of the key. */
export type AdminUserFilters = {
  q?: ListQuery["q"];
  status?: ListQuery["status"];
  type?: ListQuery["type"];
};
