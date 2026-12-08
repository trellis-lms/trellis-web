import { PERMISSIONS } from "./auth.constants";

/** Product labels for the permissions exposed by the current identity contract. */
export const ACCOUNT_PERMISSION_ITEMS = [
  { permission: PERMISSIONS.NOTIFICATION_READ, key: "read" },
  { permission: PERMISSIONS.NOTIFICATION_READ_STAFF, key: "staff" },
  { permission: PERMISSIONS.NOTIFICATION_MANAGE, key: "manage" },
] as const;
export const ACCOUNT_AVATAR_SIZE = 64;

export const ACCOUNT_PREVIEW_USER_IDS = { ADMIN: "u-admin", MEMBER: "u-member", STAFF: "u-staff" } as const;
export const ACCOUNT_PREVIEW_ROLES = { ADMIN: "admin", MEMBER: "member" } as const;
