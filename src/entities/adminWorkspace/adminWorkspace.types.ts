import type { ScopeId, PreviewError } from "@/entities/identityAdmin/identityAdmin.types";
import type {
  NotificationAudience,
  NotificationSeverity,
} from "@/entities/notification/notification.constants";
import type { NotificationListItem } from "@/entities/notification/notification.types";
import type {
  PRIVACY_STATES,
  SETTING_IDS,
  SETTING_KINDS,
  SOURCE_STATES,
  WORKSPACE_ACTIONS,
  WORKSPACE_ERRORS,
} from "./adminWorkspace.constants";

export type WorkspaceAction = (typeof WORKSPACE_ACTIONS)[keyof typeof WORKSPACE_ACTIONS];
export type PrivacyState = (typeof PRIVACY_STATES)[keyof typeof PRIVACY_STATES];
export type SettingId = (typeof SETTING_IDS)[keyof typeof SETTING_IDS];
export type SourceState = (typeof SOURCE_STATES)[keyof typeof SOURCE_STATES];
export type WorkspaceError = PreviewError | (typeof WORKSPACE_ERRORS)[keyof typeof WORKSPACE_ERRORS];
export type Organization = { id: string; name: string; scope: ScopeId; ownerId: string };
export type PrivacyRequest = {
  id: string;
  userId: string;
  scope: ScopeId;
  kind: "export" | "deletion";
  state: PrivacyState;
  createdAt: string;
  correlationId: string;
  retentionReason: string | null;
};
export type SettingVersion = { version: number; value: string; reason: string; at: string };
export type PlatformSetting = {
  id: SettingId;
  kind: (typeof SETTING_KINDS)[keyof typeof SETTING_KINDS];
  value: string;
  defaultValue: string;
  min: number;
  max: number;
  history: SettingVersion[];
  revision: number;
  isFlag: boolean;
};
export type AdminAnnouncement = Pick<NotificationListItem, keyof NotificationListItem> & {
  id: string;
  body: string;
  scope: ScopeId;
  revision: number;
};
export type WorkspaceAudit = {
  id: string;
  action: WorkspaceAction;
  target: string;
  scope: ScopeId;
  reason: string;
  at: string;
  correlationId: string;
};
export type WorkspaceModel = {
  organizations: Organization[];
  privacy: PrivacyRequest[];
  settings: PlatformSetting[];
  announcements: AdminAnnouncement[];
  audit: WorkspaceAudit[];
  sequence: number;
};
export type WorkspaceCommand = {
  kind: WorkspaceAction;
  target: string;
  scope: ScopeId;
  reason: string;
  value?: string;
  expectedRevision?: number;
  title?: string;
  body?: string;
  audience?: NotificationAudience;
  severity?: NotificationSeverity;
};
export type WorkspaceResult = { ok: true; model: WorkspaceModel } | { ok: false; error: WorkspaceError };
