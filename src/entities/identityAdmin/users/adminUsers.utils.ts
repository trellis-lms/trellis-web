import { ADMIN_USER_STATUSES, ADMIN_USER_TYPES } from "./adminUsers.constants";
import type { AdminUserStatus, AdminUserType } from "./adminUsers.types";

const isOneOf = <T extends string>(values: Record<string, T>, raw: string | null | undefined): raw is T =>
  Object.values(values).some((value) => value === raw);

/** A hand-edited URL may carry anything; only a value the contract knows becomes a filter. */
export const parseUserStatus = (raw: string | null): AdminUserStatus | undefined =>
  isOneOf(ADMIN_USER_STATUSES, raw) ? raw : undefined;

export const parseUserType = (raw: string | null): AdminUserType | undefined =>
  isOneOf(ADMIN_USER_TYPES, raw) ? raw : undefined;
