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
export type SetUserPasswordRequest = components["schemas"]["SetUserPasswordRequest"];
export type UpdateUserRequest = components["schemas"]["UpdateUserRequest"];
export type DeletedUser = components["schemas"]["DeletedUserView"];

export type AdminUserProtection = NonNullable<AdminUserDetail["protection"]>;

export type AdminUserStatus = AdminUserDetail["status"];
export type AdminUserType = AdminUserDetail["type"];
export type SessionEndReason = NonNullable<AdminUserSession["endReason"]>;

export type AdminUserListQuery = NonNullable<operations["list_1"]["parameters"]["query"]>;

export type AdminUserCreatedWindow =
  (typeof ADMIN_USER_CREATED_WINDOWS)[keyof typeof ADMIN_USER_CREATED_WINDOWS];
export type AdminUserSignInWindow =
  (typeof ADMIN_USER_SIGN_IN_WINDOWS)[keyof typeof ADMIN_USER_SIGN_IN_WINDOWS];

/**
 * The directory filters; the cursor is managed by the infinite query and is not part of the key.
 * `created` and `signedIn` are windows ("the last 7 days"); each request turns them into instants.
 */
export type AdminUserFilters = {
  q?: AdminUserListQuery["q"];
  status?: AdminUserListQuery["status"];
  type?: AdminUserListQuery["type"];
  role?: AdminUserListQuery["role"];
  created?: AdminUserCreatedWindow;
  signedIn?: AdminUserSignInWindow;
};

/** A directory row; the backend list does not send the roles and the last sign-in yet. */
export type AdminUserListItem = AdminUserSummary & { globalRoles?: string[]; lastSignInAt?: string };
export type AdminUserListPage = Omit<AdminUserPage, "items"> & { items: AdminUserListItem[] };
