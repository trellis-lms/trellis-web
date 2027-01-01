import { del, get, patch, post } from "@/shared/api/http";
import type { Locale } from "@/i18n/routing";
import { HTTP_HEADERS } from "@/shared/constants/http";
import { CURSOR_QUERY } from "@/shared/constants/pagination";
import { ADMIN_USERS_API } from "./adminUsers.constants";
import type {
  AdminUserDetail,
  AdminUserFilters,
  AdminUserListPage,
  AdminUserSessionPage,
  DeletedUser,
  RevokedSessions,
  SetUserPasswordRequest,
  UpdateUserRequest,
  UserAdminReasonRequest,
} from "./adminUsers.types";
import { toAdminUserQuery } from "./adminUsers.utils";

/** Every write names who it concerns and why; the key makes a retried click act once. */
const idempotent = (key: string) => ({ headers: { [HTTP_HEADERS.IDEMPOTENCY_KEY]: key } });

export const adminUsersApi = {
  list: (filters: AdminUserFilters, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<AdminUserListPage>(ADMIN_USERS_API.LIST, {
      params: {
        ...toAdminUserQuery(filters, Date.now()),
        [CURSOR_QUERY.FIRST]: first,
        [CURSOR_QUERY.AFTER]: after,
      },
      signal,
    }),

  detail: (userId: string, signal?: AbortSignal) =>
    get<AdminUserDetail>(ADMIN_USERS_API.DETAIL, { pathParams: { userId }, signal }),

  sessions: (userId: string, first: number, after: string | undefined, signal?: AbortSignal) =>
    get<AdminUserSessionPage>(ADMIN_USERS_API.SESSIONS, {
      pathParams: { userId },
      params: { [CURSOR_QUERY.FIRST]: first, [CURSOR_QUERY.AFTER]: after },
      signal,
    }),

  /** A changed address is only mailed a link, in the language of the screen that asked. */
  update: (userId: string, body: UpdateUserRequest, locale: Locale) =>
    patch<AdminUserDetail>(ADMIN_USERS_API.DETAIL, body, {
      pathParams: { userId },
      headers: { [HTTP_HEADERS.ACCEPT_LANGUAGE]: locale },
    }),

  remove: (userId: string) => del<DeletedUser>(ADMIN_USERS_API.DETAIL, { pathParams: { userId } }),

  suspend: (userId: string, body: UserAdminReasonRequest, key: string) =>
    post<AdminUserDetail>(ADMIN_USERS_API.SUSPEND, body, { pathParams: { userId }, ...idempotent(key) }),

  restore: (userId: string, body: UserAdminReasonRequest, key: string) =>
    post<AdminUserDetail>(ADMIN_USERS_API.RESTORE, body, { pathParams: { userId }, ...idempotent(key) }),

  /** The mail to the account is written in the language of the screen that asked. */
  setPassword: (userId: string, body: SetUserPasswordRequest, key: string, locale: Locale) =>
    post<AdminUserDetail>(ADMIN_USERS_API.SET_PASSWORD, body, {
      pathParams: { userId },
      headers: { ...idempotent(key).headers, [HTTP_HEADERS.ACCEPT_LANGUAGE]: locale },
    }),

  revokeSessions: (userId: string, body: UserAdminReasonRequest, key: string) =>
    post<RevokedSessions>(ADMIN_USERS_API.REVOKE_SESSIONS, body, {
      pathParams: { userId },
      ...idempotent(key),
    }),

  revokeSession: (userId: string, sessionId: string, body: UserAdminReasonRequest, key: string) =>
    post<undefined>(ADMIN_USERS_API.REVOKE_SESSION, body, {
      pathParams: { userId, sessionId },
      ...idempotent(key),
    }),
};
