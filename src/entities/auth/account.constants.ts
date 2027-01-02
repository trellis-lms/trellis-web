import { AREA_IDS } from "@/shared/navigation/appAreas.constants";
import type { AreaId } from "@/shared/navigation/appAreas.types";
import { PERMISSIONS, type Permission } from "./auth.constants";

/**
 * Every permission in product language: the i18n key under `account.permissions.<key>` and the
 * area it belongs to. A `Record` over `Permission`, so a new permission without an entry fails
 * typecheck, and `permissionLabels.test.ts` fails when a locale lacks its label.
 */
export const PERMISSION_CATALOG = {
  [PERMISSIONS.NOTIFICATION_READ]: { key: "notificationRead", area: AREA_IDS.LEARNER },
  [PERMISSIONS.NOTIFICATION_READ_STAFF]: { key: "notificationReadStaff", area: AREA_IDS.LEARNER },
  [PERMISSIONS.VIDEO_STUDY_USE]: { key: "videoStudyUse", area: AREA_IDS.LEARNER },
  [PERMISSIONS.TEACH]: { key: "teach", area: AREA_IDS.INSTRUCTOR },
  [PERMISSIONS.EXAM_ROUND_MANAGE]: { key: "examRoundManage", area: AREA_IDS.INSTRUCTOR },
  [PERMISSIONS.EXAM_ATTEMPT_RECOVER]: { key: "examAttemptRecover", area: AREA_IDS.ADMIN },
  [PERMISSIONS.EXAM_DEVICE_READ]: { key: "examDeviceRead", area: AREA_IDS.ADMIN },
  [PERMISSIONS.NOTIFICATION_MANAGE]: { key: "notificationManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.CAPTION_SOURCE_MANAGE]: { key: "captionSourceManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.PUBLIC_VIDEO_MODERATE]: { key: "publicVideoModerate", area: AREA_IDS.ADMIN },
  [PERMISSIONS.CAPTION_KEY_MANAGE]: { key: "captionKeyManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.TRANSLATION_PROVIDER_MANAGE]: { key: "translationManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.TRANSLATION_KEY_MANAGE]: { key: "translationKeyManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.SETTINGS_READ]: { key: "settingsRead", area: AREA_IDS.ADMIN },
  [PERMISSIONS.SETTINGS_WRITE]: { key: "settingsWrite", area: AREA_IDS.ADMIN },
  [PERMISSIONS.MAINTENANCE_MANAGE]: { key: "maintenanceManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.SEO_MANAGE]: { key: "seoManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.AUDIT_READ]: { key: "auditRead", area: AREA_IDS.ADMIN },
  [PERMISSIONS.AUDIT_EXPORT]: { key: "auditExport", area: AREA_IDS.ADMIN },
  [PERMISSIONS.FEEDBACK_MANAGE]: { key: "feedbackManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.MAIL_SETTINGS_MANAGE]: { key: "mailSettingsManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.USER_READ]: { key: "userRead", area: AREA_IDS.ADMIN },
  [PERMISSIONS.USER_MANAGE]: { key: "userManage", area: AREA_IDS.ADMIN },
  [PERMISSIONS.USER_SET_PASSWORD]: { key: "userSetPassword", area: AREA_IDS.ADMIN },
  [PERMISSIONS.USER_DELETE]: { key: "userDelete", area: AREA_IDS.ADMIN },
  [PERMISSIONS.ROLE_GRANTS_MANAGE]: { key: "roleGrantsManage", area: AREA_IDS.ADMIN },
} as const satisfies Record<Permission, { key: string; area: AreaId }>;

/** Areas in the order the account page lists them. */
export const PERMISSION_AREA_ORDER: readonly AreaId[] = [
  AREA_IDS.LEARNER,
  AREA_IDS.INSTRUCTOR,
  AREA_IDS.ADMIN,
];

export const ACCOUNT_AVATAR_SIZE = 64;

export const ACCOUNT_PREVIEW_USER_IDS = {
  ADMIN: "u-admin",
  MEMBER: "u-member",
  /** The second sample student, in a different class from `MEMBER`. */
  SECOND_MEMBER: "u-member-2",
  STAFF: "u-staff",
} as const;
export const ACCOUNT_PREVIEW_ROLES = { ADMIN: "admin", MEMBER: "member" } as const;
