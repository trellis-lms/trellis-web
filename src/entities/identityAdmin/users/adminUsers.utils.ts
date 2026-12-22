import { GRANTABLE_ROLES } from "../grants/roleGrants.constants";
import {
  ADMIN_USER_CREATED_WINDOWS,
  ADMIN_USER_SIGN_IN_WINDOWS,
  ADMIN_USER_STATUSES,
  ADMIN_USER_TYPES,
} from "./adminUsers.constants";
import type {
  AdminUserCreatedWindow,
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
