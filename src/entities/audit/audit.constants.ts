import type { ErrorMessageMap } from "@/shared/api/errors";
import type { SecurityAction, SecurityOutcome } from "./audit.types";

export const AUDIT_API = {
  EVENTS: "/api/platform/audit-events",
  EXPORT: "/api/platform/audit-events/export",
  SETTINGS: "/api/platform/audit-settings",
  SECURITY_EVENTS: "/api/platform/security-events",
} as const;

export const AUDIT_TABS = { ACTIVITY: "activity", SECURITY: "security" } as const;

/** Query-string names of the screen. */
export const AUDIT_QUERY = {
  TAB: "tab",
  ACTOR: "actor",
  ACTION: "action",
  TYPE: "type",
  ID: "id",
  CORRELATION: "correlation",
  OUTCOME: "outcome",
  ERROR: "error",
  FROM: "from",
  TO: "to",
} as const;

export const AUDIT_PAGE_SIZE = 25;
/** How many entries the maintenance screen shows before pointing at the full list. */
export const AUDIT_RECENT_SIZE = 5;
export const AUDIT_FILTER_ALL = "all";
export const AUDIT_FILTER_DEBOUNCE_MS = 400;
export const AUDIT_EXPORT_FILE_NAME = "audit-events.csv";
export const AUDIT_PERSON_SEARCH_LIMIT = 10;
export const AUDIT_NAME_STALE_MS = 5 * 60_000;

export const AUDIT_ACTOR_TYPES = {
  USER: "USER",
  SERVICE: "SERVICE",
  SYSTEM: "SYSTEM",
  ANONYMOUS: "ANONYMOUS",
} as const;

export const SECURITY_ACTIONS = {
  LOGIN: "LOGIN",
  REGISTER: "REGISTER",
  VERIFY_EMAIL: "VERIFY_EMAIL",
  REFRESH: "REFRESH",
  LOGOUT: "LOGOUT",
  FORGOT_PASSWORD: "FORGOT_PASSWORD",
  RESET_PASSWORD: "RESET_PASSWORD",
  ROLE_GRANT: "ROLE_GRANT",
  ROLE_REVOKE: "ROLE_REVOKE",
  ROLE_GRANT_LIST: "ROLE_GRANT_LIST",
  COURSE_ACCESS: "COURSE_ACCESS",
  NOTIFICATION_ACCESS: "NOTIFICATION_ACCESS",
  QUESTION_SET_ACCESS: "QUESTION_SET_ACCESS",
  CLASS_ACCESS: "CLASS_ACCESS",
  VIDEO_TRANSCRIPT_ACCESS: "VIDEO_TRANSCRIPT_ACCESS",
  AUTHENTICATE: "AUTHENTICATE",
  REFRESH_REPLAY: "REFRESH_REPLAY",
  PREVIEW_START: "PREVIEW_START",
  USER_ADMIN: "USER_ADMIN",
  AUDIT_ACCESS: "AUDIT_ACCESS",
  DATA_EXPORT: "DATA_EXPORT",
  PLATFORM_ADMIN: "PLATFORM_ADMIN",
  CAPTION_SOURCE_ACCESS: "CAPTION_SOURCE_ACCESS",
  TRANSLATION_PROVIDER_ACCESS: "TRANSLATION_PROVIDER_ACCESS",
  VIDEO_MODERATION: "VIDEO_MODERATION",
  WORKER_ACCESS: "WORKER_ACCESS",
} as const satisfies Record<SecurityAction, SecurityAction>;

export const SECURITY_OUTCOMES = {
  SUCCESS: "SUCCESS",
  REJECTED: "REJECTED",
  ERROR: "ERROR",
} as const satisfies Record<SecurityOutcome, SecurityOutcome>;

export const AUDIT_AGGREGATE_MAINTENANCE = "PlatformMaintenance";
export const AUDIT_AGGREGATE_USER = "User";

/**
 * The `action` values the backend's recorders write, each with its message key (a key cannot hold
 * the dots of the code). A code missing here still shows, under a neutral label.
 */
export const AUDIT_ACTION_KEYS = {
  "platform.audit.exported": "auditExported",
  "maintenance.enabled": "maintenanceEnabled",
  "maintenance.disabled": "maintenanceDisabled",
  "maintenance.updated": "maintenanceUpdated",
  "seo.updated": "seoUpdated",
  "identity.login": "login",
  "identity.logout": "logout",
  "identity.session.replaced": "sessionReplaced",
  "identity.session.revoked": "sessionRevoked",
  "identity.sessions.revoked": "sessionsRevoked",
  "identity.register": "registered",
  "identity.user-provisioned": "userProvisioned",
  "identity.first-account-created": "firstAccountCreated",
  "identity.teaching.started": "teachingStarted",
  "identity.verify-email": "emailVerified",
  "identity.forgot-password": "passwordForgotten",
  "identity.reset-password": "passwordReset",
  "identity.user.suspended": "userSuspended",
  "identity.user.restored": "userRestored",
  "identity.user.password-set": "userPasswordSet",
  "identity.user.name-changed": "userNameChanged",
  "identity.user.email-change-requested": "userEmailChangeRequested",
  "identity.user.email-changed": "userEmailChanged",
  "identity.user.deleted": "userDeleted",
  "identity.user.anonymised": "userAnonymised",
  "identity.password-replaced": "passwordReplaced",
  "platform.role-grant.granted": "roleGranted",
  "platform.role-grant.revoked": "roleRevoked",
  "auth.methods.updated": "signInMethodsUpdated",
  "preview.started": "previewStarted",
  "preview.ended": "previewEnded",
  "class.created": "classCreated",
  "class.edited": "classEdited",
  "class.archived": "classArchived",
  "class.restored": "classRestored",
  "class-member.removed": "classMemberRemoved",
  "class-invite.created": "inviteCreated",
  "class-invite.accepted": "inviteAccepted",
  "class-invite.revoked": "inviteRevoked",
  "exam-round.created": "roundCreated",
  "exam-round.updated": "roundUpdated",
  "exam-round.opened": "roundOpened",
  "exam-round.closed": "roundClosed",
  "exam-round.cancelled": "roundCancelled",
  "exam-round.archived": "roundArchived",
  "exam-round.reminded": "roundReminded",
  "exam-round.participants-restricted": "roundParticipantsRestricted",
  "exam-round.alias-changed": "roundAliasChanged",
  "question.created": "questionCreated",
  "question.revised": "questionRevised",
  "question-set.created": "examCreated",
  "question-set.revised": "examRevised",
  "question-set.questions-copied": "examQuestionsCopied",
  "question-bank.created": "bankCreated",
  "question-bank.renamed": "bankRenamed",
  "question-bank.archived": "bankArchived",
  "course.created": "courseCreated",
  "course.updated": "courseUpdated",
  "course.activated": "courseActivated",
  "course.archived": "courseArchived",
  "notification.created": "notificationCreated",
  "notification.updated": "notificationUpdated",
  "notification.published": "notificationPublished",
  "notification.archived": "notificationArchived",
  "caption-source.key-saved": "captionKeySaved",
  "caption-source.key-removed": "captionKeyRemoved",
  "caption-source.policy-updated": "captionPolicyUpdated",
  "translation-provider.key-saved": "translationKeySaved",
  "translation-provider.key-removed": "translationKeyRemoved",
  "translation-provider.policy-updated": "translationPolicyUpdated",
  "translation-provider.tested": "translationProviderTested",
  "events.dlq_replayed": "failedTasksRetried",
  "read_model.rebuilt": "displayDataRestored",
  "identity.feedback.state-changed": "feedbackStateChanged",
  "identity.mail-settings.updated": "mailSettingsUpdated",
  "identity.mail-settings.tested": "mailSettingsTested",
} as const;

export const AUDIT_AGGREGATE_KEYS = {
  AuditExport: "auditExport",
  [AUDIT_AGGREGATE_MAINTENANCE]: "maintenance",
  PlatformSeo: "seo",
  Identity: "account",
  [AUDIT_AGGREGATE_USER]: "user",
  UserSession: "userSession",
  PreviewSession: "previewSession",
  AuthMethodSettings: "signInSettings",
  RoleGrant: "roleGrant",
  CaptionProviderKey: "captionKey",
  CaptionSourcePolicy: "captionPolicy",
  TranslationProviderKey: "translationKey",
  TranslationProviderPolicy: "translationPolicy",
  Notification: "notification",
  TeachingClass: "teachingClass",
  ClassInvite: "classInvite",
  ExamRound: "examRound",
  Question: "question",
  QuestionSet: "exam",
  QuestionBank: "questionBank",
  Course: "course",
  EventTopic: "backgroundTask",
  ReadModel: "displayData",
  Feedback: "feedback",
  MailSettings: "mailSettings",
} as const;

/** Backend error codes of this screen. */
export const AUDIT_ERRORS = {
  EXPORT_TOO_LARGE: "AUDIT_EXPORT_TOO_LARGE",
  INVALID_TIME_RANGE: "INVALID_TIME_RANGE",
  RATE_LIMITED: "RATE_LIMITED",
} as const;

export const AUDIT_ERROR_MESSAGES: ErrorMessageMap = {
  [AUDIT_ERRORS.EXPORT_TOO_LARGE]: "adminAccess.auditLog.errors.exportTooLarge",
  [AUDIT_ERRORS.RATE_LIMITED]: "adminAccess.auditLog.errors.exportRateLimited",
  [AUDIT_ERRORS.INVALID_TIME_RANGE]: "adminAccess.auditLog.errors.timeRange",
};
