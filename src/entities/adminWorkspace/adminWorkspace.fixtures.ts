import { PREVIEW_NOW, RECIPIENT_ID, SCOPE_IDS } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  NOTIFICATION_AUDIENCES,
  NOTIFICATION_SEVERITIES,
  NOTIFICATION_STATUSES,
} from "@/entities/notification/notification.constants";
import { DEFAULT_FEATURE_FLAGS } from "@/shared/lib/featureFlags";
import { PRIVACY_STATES, SETTING_IDS, SETTING_KINDS, WORKSPACE_ACTIONS } from "./adminWorkspace.constants";
import type { WorkspaceModel } from "./adminWorkspace.types";

// Composed UI fixtures until governance, privacy and configuration read contracts are available.
// They reference the identity preview IDs and preserve the existing notification wire vocabulary.
export function createWorkspaceModel(): WorkspaceModel {
  return {
    organizations: [
      { id: "org-academy", name: "Academy", scope: SCOPE_IDS.ACADEMY, ownerId: "1001" },
      { id: "org-lab", name: "Learning Lab", scope: SCOPE_IDS.LAB, ownerId: "1003" },
    ],
    privacy: [
      {
        id: "privacy-1",
        userId: RECIPIENT_ID,
        scope: SCOPE_IDS.ACADEMY,
        kind: "export",
        state: PRIVACY_STATES.REQUESTED,
        createdAt: PREVIEW_NOW,
        correlationId: "privacy-export-example",
        retentionReason: null,
      },
      {
        id: "privacy-2",
        userId: "1005",
        scope: SCOPE_IDS.ACADEMY,
        kind: "deletion",
        state: PRIVACY_STATES.RETENTION_HOLD,
        createdAt: "2026-11-28T08:00:00Z",
        correlationId: "privacy-retention-example",
        retentionReason: "Assessment records retained while an existing review is open.",
      },
      {
        id: "privacy-3",
        userId: "1007",
        scope: SCOPE_IDS.LAB,
        kind: "export",
        state: PRIVACY_STATES.COMPLETED,
        createdAt: "2026-11-25T08:00:00Z",
        correlationId: "privacy-completed-example",
        retentionReason: null,
      },
    ],
    settings: [
      {
        id: SETTING_IDS.UPLOAD_LIMIT,
        kind: SETTING_KINDS.NUMBER,
        value: "25",
        defaultValue: "25",
        min: 1,
        max: 100,
        revision: 1,
        isFlag: false,
        history: [{ version: 1, value: "25", reason: "Initial sample configuration", at: PREVIEW_NOW }],
      },
      {
        id: SETTING_IDS.INACTIVITY,
        kind: SETTING_KINDS.NUMBER,
        value: "30",
        defaultValue: "30",
        min: 5,
        max: 120,
        revision: 1,
        isFlag: false,
        history: [{ version: 1, value: "30", reason: "Initial sample configuration", at: PREVIEW_NOW }],
      },
      {
        id: SETTING_IDS.NOTIFICATION_SEARCH,
        kind: SETTING_KINDS.BOOLEAN,
        value: String(DEFAULT_FEATURE_FLAGS.notificationSearch),
        defaultValue: String(DEFAULT_FEATURE_FLAGS.notificationSearch),
        min: 0,
        max: 1,
        revision: 1,
        isFlag: true,
        history: [
          {
            version: 1,
            value: String(DEFAULT_FEATURE_FLAGS.notificationSearch),
            reason: "Safe default",
            at: PREVIEW_NOW,
          },
        ],
      },
    ],
    announcements: [
      {
        id: "announcement-1",
        code: "announcement-1",
        title: "Welcome to the winter term",
        body: "Please check the opening hours before the first week.",
        scope: SCOPE_IDS.ACADEMY,
        revision: 1,
        status: NOTIFICATION_STATUSES.DRAFT,
        audience: NOTIFICATION_AUDIENCES.ALL,
        severity: NOTIFICATION_SEVERITIES.INFO,
        createdAt: PREVIEW_NOW,
      },
      {
        id: "announcement-2",
        code: "announcement-2",
        title: "Library maintenance window",
        body: "Some library resources will be temporarily unavailable.",
        scope: SCOPE_IDS.GLOBAL,
        revision: 1,
        status: NOTIFICATION_STATUSES.PUBLISHED,
        audience: NOTIFICATION_AUDIENCES.ALL,
        severity: NOTIFICATION_SEVERITIES.WARNING,
        createdAt: "2026-11-29T08:00:00Z",
        publishedAt: "2026-11-30T08:00:00Z",
      },
    ],
    audit: [
      {
        id: "workspace-audit-initial",
        action: WORKSPACE_ACTIONS.SAVE_SETTING,
        target: SETTING_IDS.INACTIVITY,
        scope: SCOPE_IDS.GLOBAL,
        reason: "Initial sample configuration",
        at: "2026-11-30T08:00:00Z",
        correlationId: "preview-initial-config",
      },
    ],
    sequence: 3000,
  };
}
