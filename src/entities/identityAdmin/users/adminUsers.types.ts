import type { components, operations } from "@/shared/api/generated/openapi";
import type { ADMIN_USER_CREATED_WINDOWS, ADMIN_USER_SIGN_IN_WINDOWS } from "./adminUsers.constants";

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

export type AdminUserCreatedWindow =
  (typeof ADMIN_USER_CREATED_WINDOWS)[keyof typeof ADMIN_USER_CREATED_WINDOWS];
export type AdminUserSignInWindow =
  (typeof ADMIN_USER_SIGN_IN_WINDOWS)[keyof typeof ADMIN_USER_SIGN_IN_WINDOWS];

/**
 * The directory filters; the cursor is managed by the infinite query and is not part of the key.
 * `role`, `created` and `signedIn` run ahead of the contract: the mock answers them and the
 * backend list query gains them before this screen goes live.
 */
export type AdminUserFilters = {
  q?: ListQuery["q"];
  status?: ListQuery["status"];
  type?: ListQuery["type"];
  role?: string;
  created?: AdminUserCreatedWindow;
  signedIn?: AdminUserSignInWindow;
};

/** A directory row: the contract's view plus the roles and last sign-in the list will also return. */
export type AdminUserListItem = AdminUserSummary & { globalRoles?: string[]; lastSignInAt?: string };
export type AdminUserListPage = Omit<AdminUserPage, "items"> & { items: AdminUserListItem[] };
