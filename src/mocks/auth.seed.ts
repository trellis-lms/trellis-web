import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
import { PERMISSIONS, type Permission } from "@/entities/auth/auth.constants";

/**
 * Sample accounts for the mock backend and e2e tests. Test values only: `.test` addresses
 * and throwaway passwords that exist nowhere but this file.
 */
export type SeedUser = {
  id: string;
  email: string;
  password: string;
  displayName: string;
  permissions: Permission[];
};

export const SEED_USERS: readonly SeedUser[] = [
  {
    id: ACCOUNT_PREVIEW_USER_IDS.MEMBER,
    email: "member@example.test",
    password: "member-pass",
    displayName: "Minh Anh",
    permissions: [PERMISSIONS.NOTIFICATION_READ, PERMISSIONS.VIDEO_STUDY_USE],
  },
  {
    id: ACCOUNT_PREVIEW_USER_IDS.SECOND_MEMBER,
    email: "hana@example.test",
    password: "hana-pass",
    displayName: "Hana Kim",
    permissions: [PERMISSIONS.NOTIFICATION_READ, PERMISSIONS.VIDEO_STUDY_USE],
  },
  {
    id: ACCOUNT_PREVIEW_USER_IDS.STAFF,
    email: "staff@example.test",
    password: "staff-pass",
    displayName: "Quang Huy",
    permissions: [PERMISSIONS.NOTIFICATION_READ, PERMISSIONS.NOTIFICATION_READ_STAFF],
  },
  {
    id: ACCOUNT_PREVIEW_USER_IDS.ADMIN,
    email: "admin@example.test",
    password: "admin-pass",
    displayName: "Lan Chi",
    permissions: [
      PERMISSIONS.CAPTION_SOURCE_MANAGE,
      PERMISSIONS.CAPTION_KEY_MANAGE,
      PERMISSIONS.PUBLIC_VIDEO_MODERATE,
      PERMISSIONS.NOTIFICATION_READ,
      PERMISSIONS.NOTIFICATION_READ_STAFF,
      PERMISSIONS.NOTIFICATION_MANAGE,
      PERMISSIONS.VIDEO_STUDY_USE,
      PERMISSIONS.TEACH,
      PERMISSIONS.SETTINGS_READ,
      PERMISSIONS.SETTINGS_WRITE,
      PERMISSIONS.MAINTENANCE_MANAGE,
      PERMISSIONS.SEO_MANAGE,
      PERMISSIONS.AUDIT_READ,
      PERMISSIONS.AUDIT_EXPORT,
      PERMISSIONS.USER_READ,
      PERMISSIONS.USER_MANAGE,
      PERMISSIONS.USER_DELETE,
      PERMISSIONS.ROLE_GRANTS_MANAGE,
      PERMISSIONS.FEEDBACK_MANAGE,
      PERMISSIONS.MAIL_SETTINGS_MANAGE,
    ],
  },
];
