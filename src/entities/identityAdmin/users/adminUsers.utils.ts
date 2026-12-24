import { GRANTABLE_ROLES } from "../grants/roleGrants.constants";
import {
  ADMIN_USER_CREATED_WINDOWS,
  ADMIN_USER_SIGN_IN_WINDOWS,
  ADMIN_USER_STATUSES,
  ADMIN_USER_TYPES,
  ADMIN_USER_WINDOW_DAYS as DAYS,
} from "./adminUsers.constants";
import type {
  AdminUserCreatedWindow,
  AdminUserFilters,
  AdminUserListQuery,
  AdminUserSignInWindow,
  AdminUserStatus,
  AdminUserType,
} from "./adminUsers.types";

const isOneOf = <T extends string>(values: Record<string, T>, raw: string | null | undefined): raw is T =>
  Object.values(values).some((value) => value === raw);

/** A hand-edited URL may carry anything; only a value the contract knows becomes a filter. */
export const parseUserStatus = (raw: string | null): AdminUserStatus | undefined =>
  isOneOf(ADMIN_USER_STATUSES, raw) ? raw : undefined;

export const parseUserType = (raw: string | null): AdminUserType | undefined =>
  isOneOf(ADMIN_USER_TYPES, raw) ? raw : undefined;

export const parseUserRole = (raw: string | null): string | undefined =>
  isOneOf(GRANTABLE_ROLES, raw) ? raw : undefined;

export const parseCreatedWindow = (raw: string | null): AdminUserCreatedWindow | undefined =>
  isOneOf(ADMIN_USER_CREATED_WINDOWS, raw) ? raw : undefined;

export const parseSignInWindow = (raw: string | null): AdminUserSignInWindow | undefined =>
  isOneOf(ADMIN_USER_SIGN_IN_WINDOWS, raw) ? raw : undefined;

const MS_PER_DAY = 86_400_000;
const CREATED_DAYS: Record<AdminUserCreatedWindow, number> = {
  [ADMIN_USER_CREATED_WINDOWS.WEEK]: DAYS.WEEK,
  [ADMIN_USER_CREATED_WINDOWS.MONTH]: DAYS.MONTH,
  [ADMIN_USER_CREATED_WINDOWS.QUARTER]: DAYS.QUARTER,
};

function signInRange(window: AdminUserSignInWindow | undefined, daysAgo: (days: number) => string) {
  switch (window) {
    case ADMIN_USER_SIGN_IN_WINDOWS.WEEK:
      return { lastSignInFrom: daysAgo(DAYS.WEEK) };
    case ADMIN_USER_SIGN_IN_WINDOWS.MONTH:
      return { lastSignInFrom: daysAgo(DAYS.MONTH) };
    case ADMIN_USER_SIGN_IN_WINDOWS.IDLE:
      return { lastSignInTo: daysAgo(DAYS.MONTH) };
    case ADMIN_USER_SIGN_IN_WINDOWS.NEVER:
      return { neverSignedIn: true };
    default:
      return {};
  }
}

/** The list request of the filters: a window becomes an instant, counted back from `now`. */
export function toAdminUserQuery(
  { created, signedIn, ...filters }: AdminUserFilters,
  now: number,
): AdminUserListQuery {
  const daysAgo = (days: number) => new Date(now - days * MS_PER_DAY).toISOString();
  return {
    ...filters,
    ...(created ? { createdFrom: daysAgo(CREATED_DAYS[created]) } : {}),
    ...signInRange(signedIn, daysAgo),
  };
}
