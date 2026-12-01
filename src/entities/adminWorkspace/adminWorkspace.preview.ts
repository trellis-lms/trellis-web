import {
  ACCOUNT_STATES,
  CAPABILITIES,
  OUTCOMES,
  PREVIEW_ERRORS,
  PREVIEW_NOW,
  SCOPE_IDS,
} from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleScope } from "@/entities/identityAdmin/identityAdmin.preview";
import type {
  Capability,
  Outcome,
  Persona,
  PreviewModel,
} from "@/entities/identityAdmin/identityAdmin.types";
import {
  NOTIFICATION_AUDIENCES,
  NOTIFICATION_SEVERITIES,
  NOTIFICATION_STATUSES,
} from "@/entities/notification/notification.constants";
import {
  BOOLEAN_VALUES,
  ENROLLMENT_STATES,
  SETTING_KINDS,
  WORKSPACE_ACTIONS,
  WORKSPACE_ERRORS,
} from "./adminWorkspace.constants";
import type {
  PlatformSetting,
  WorkspaceCommand,
  WorkspaceError,
  WorkspaceModel,
  WorkspaceResult,
} from "./adminWorkspace.types";

type WorkspaceActor = {
  persona: Persona;
  can: (capability: Capability) => boolean;
  identity: PreviewModel;
  outcome: Outcome;
};

export function requiredWorkspaceCapability(command: WorkspaceCommand): Capability {
  switch (command.kind) {
    case WORKSPACE_ACTIONS.SUSPEND_ENROLLMENT:
    case WORKSPACE_ACTIONS.RESTORE_ENROLLMENT:
      return CAPABILITIES.GOVERNANCE_WRITE;
    case WORKSPACE_ACTIONS.SAVE_SETTING:
    case WORKSPACE_ACTIONS.ROLLBACK_SETTING:
      return CAPABILITIES.SETTINGS_WRITE;
    default:
      return CAPABILITIES.ANNOUNCEMENTS_WRITE;
  }
}

function validSettingValue(setting: PlatformSetting, value: string): boolean {
  if (setting.kind === SETTING_KINDS.BOOLEAN) {
    return value === BOOLEAN_VALUES.ON || value === BOOLEAN_VALUES.OFF;
  }
  const number = Number(value);
  return value.trim() !== "" && Number.isInteger(number) && number >= setting.min && number <= setting.max;
}

function validateWorkspaceCommand(
  model: WorkspaceModel,
  command: WorkspaceCommand,
  actor: WorkspaceActor,
): WorkspaceError | null {
  if (!actor.can(requiredWorkspaceCapability(command))) {
    return PREVIEW_ERRORS.FORBIDDEN;
  }
  if (!command.reason.trim()) {
    return PREVIEW_ERRORS.REQUIRED;
  }
  if (!visibleScope(command.scope, actor.persona)) {
    return PREVIEW_ERRORS.OUT_OF_SCOPE;
  }

  if (
    command.kind === WORKSPACE_ACTIONS.SUSPEND_ENROLLMENT ||
    command.kind === WORKSPACE_ACTIONS.RESTORE_ENROLLMENT
  ) {
    const enrollment = model.enrollments.find((item) => item.id === command.target);
    if (!enrollment || enrollment.scope !== command.scope) {
      return PREVIEW_ERRORS.INVALID_TARGET;
    }
    if (command.kind === WORKSPACE_ACTIONS.RESTORE_ENROLLMENT) {
      const user = actor.identity.users.find((item) => item.id === enrollment.userId);
      const course = model.courses.find((item) => item.id === enrollment.courseId);
      if (
        user?.state !== ACCOUNT_STATES.ACTIVE ||
        !course?.published ||
        enrollment.state !== ENROLLMENT_STATES.SUSPENDED
      ) {
        return WORKSPACE_ERRORS.ENROLLMENT_POLICY;
      }
    } else if (enrollment.state !== ENROLLMENT_STATES.ACTIVE) {
      return PREVIEW_ERRORS.INVALID_TARGET;
    }
    return null;
  }

  if (
    command.kind === WORKSPACE_ACTIONS.SAVE_SETTING ||
    command.kind === WORKSPACE_ACTIONS.ROLLBACK_SETTING
  ) {
    const setting = model.settings.find((item) => item.id === command.target);
    if (!setting || command.scope !== SCOPE_IDS.GLOBAL) {
      return PREVIEW_ERRORS.INVALID_TARGET;
    }
    if (command.expectedRevision !== setting.revision) {
      return PREVIEW_ERRORS.CONFLICT;
    }
    const value =
      command.kind === WORKSPACE_ACTIONS.ROLLBACK_SETTING ? setting.history.at(-2)?.value : command.value;
    if (value === undefined || !validSettingValue(setting, value)) {
      return WORKSPACE_ERRORS.INVALID_SETTING;
    }
    return null;
  }

  const announcement = model.announcements.find((item) => item.id === command.target);
  if (
    announcement &&
    (announcement.scope !== command.scope || announcement.revision !== command.expectedRevision)
  ) {
    return PREVIEW_ERRORS.CONFLICT;
  }
  if (command.kind === WORKSPACE_ACTIONS.SAVE_ANNOUNCEMENT) {
    if (!command.title?.trim() || !command.body?.trim()) {
      return PREVIEW_ERRORS.REQUIRED;
    }
    if (command.target && !announcement) {
      return PREVIEW_ERRORS.INVALID_TARGET;
    }
    if (announcement && announcement.status !== NOTIFICATION_STATUSES.DRAFT) {
      return WORKSPACE_ERRORS.LOCKED;
    }
  } else if (!announcement) {
    return PREVIEW_ERRORS.INVALID_TARGET;
  } else if (
    command.kind === WORKSPACE_ACTIONS.PUBLISH_ANNOUNCEMENT &&
    announcement.status !== NOTIFICATION_STATUSES.DRAFT
  ) {
    return WORKSPACE_ERRORS.LOCKED;
  } else if (
    command.kind === WORKSPACE_ACTIONS.ARCHIVE_ANNOUNCEMENT &&
    announcement.status !== NOTIFICATION_STATUSES.PUBLISHED
  ) {
    return WORKSPACE_ERRORS.LOCKED;
  }
  return null;
}

export function applyWorkspaceCommand(
  model: WorkspaceModel,
  command: WorkspaceCommand,
  actor: WorkspaceActor,
): WorkspaceResult {
  const error = validateWorkspaceCommand(model, command, actor);
  if (error) {
    return { ok: false, error };
  }
  if (actor.outcome !== OUTCOMES.SUCCESS) {
    return { ok: false, error: actor.outcome };
  }

  const sequence = model.sequence + 1;
  const target = command.target || `announcement-${sequence}`;
  const next: WorkspaceModel = {
    ...model,
    sequence,
    audit: [
      {
        id: `workspace-audit-${sequence}`,
        action: command.kind,
        target,
        scope: command.scope,
        reason: command.reason.trim(),
        at: PREVIEW_NOW,
        correlationId: `preview-change-${sequence}`,
      },
      ...model.audit,
    ],
  };

  switch (command.kind) {
    case WORKSPACE_ACTIONS.SUSPEND_ENROLLMENT:
    case WORKSPACE_ACTIONS.RESTORE_ENROLLMENT:
      next.enrollments = model.enrollments.map((item) =>
        item.id === target
          ? {
              ...item,
              state:
                command.kind === WORKSPACE_ACTIONS.SUSPEND_ENROLLMENT
                  ? ENROLLMENT_STATES.SUSPENDED
                  : ENROLLMENT_STATES.ACTIVE,
            }
          : item,
      );
      break;
    case WORKSPACE_ACTIONS.SAVE_SETTING:
    case WORKSPACE_ACTIONS.ROLLBACK_SETTING:
      next.settings = model.settings.map((item) => {
        if (item.id !== target) {
          return item;
        }
        const value =
          command.kind === WORKSPACE_ACTIONS.ROLLBACK_SETTING ? item.history.at(-2)?.value : command.value;
        if (value === undefined) {
          return item;
        }
        const revision = item.revision + 1;
        return {
          ...item,
          value,
          revision,
          history: [
            ...item.history,
            { version: revision, value, reason: command.reason.trim(), at: PREVIEW_NOW },
          ],
        };
      });
      break;
    case WORKSPACE_ACTIONS.SAVE_ANNOUNCEMENT:
      if (!command.target) {
        next.announcements = [
          ...model.announcements,
          {
            id: target,
            code: target,
            title: command.title?.trim() ?? "",
            body: command.body?.trim() ?? "",
            status: NOTIFICATION_STATUSES.DRAFT,
            audience: command.audience ?? NOTIFICATION_AUDIENCES.ALL,
            severity: command.severity ?? NOTIFICATION_SEVERITIES.INFO,
            scope: command.scope,
            revision: 1,
            createdAt: PREVIEW_NOW,
          },
        ];
      } else {
        next.announcements = model.announcements.map((item) =>
          item.id === target
            ? {
                ...item,
                title: command.title?.trim() ?? item.title,
                body: command.body?.trim() ?? item.body,
                audience: command.audience ?? item.audience,
                severity: command.severity ?? item.severity,
                revision: item.revision + 1,
              }
            : item,
        );
      }
      break;
    case WORKSPACE_ACTIONS.PUBLISH_ANNOUNCEMENT:
    case WORKSPACE_ACTIONS.ARCHIVE_ANNOUNCEMENT:
      next.announcements = model.announcements.map((item) =>
        item.id === target
          ? {
              ...item,
              status:
                command.kind === WORKSPACE_ACTIONS.PUBLISH_ANNOUNCEMENT
                  ? NOTIFICATION_STATUSES.PUBLISHED
                  : NOTIFICATION_STATUSES.ARCHIVED,
              publishedAt: item.publishedAt ?? PREVIEW_NOW,
              revision: item.revision + 1,
            }
          : item,
      );
      break;
  }
  return { ok: true, model: next };
}
