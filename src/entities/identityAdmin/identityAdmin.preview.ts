import {
  ACCOUNT_STATES,
  ACTOR_ID,
  CAPABILITIES,
  COMMANDS,
  OUTCOMES,
  PERSONAS,
  PREVIEW_ERRORS,
  PREVIEW_NOW,
  RECIPIENT_ID,
  ROLE_IDS,
  SCOPE_IDS,
} from "./identityAdmin.constants";
import { ADMIN_ROLES } from "./identityAdmin.fixtures";
import type {
  AdminGrant,
  AdminUser,
  Capability,
  Outcome,
  Persona,
  PreviewCommand,
  PreviewError,
  PreviewModel,
  PreviewResult,
  ScopeId,
} from "./identityAdmin.types";

type CommandContext = {
  model: PreviewModel;
  command: PreviewCommand;
  persona: Persona;
  capabilities: readonly Capability[];
  isProvisioning: boolean;
  target: AdminUser | undefined;
  grant: AdminGrant | undefined;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function activeGrant(grant: AdminGrant): boolean {
  return !grant.revoked && (grant.expiresAt === null || grant.expiresAt > PREVIEW_NOW);
}

export function recipientCapabilities(model: PreviewModel): Capability[] {
  const recipient = model.users.find((user) => user.id === RECIPIENT_ID);
  if (recipient?.state !== ACCOUNT_STATES.ACTIVE) {
    return [];
  }

  const capabilities = model.grants
    .filter((grant) => grant.userId === RECIPIENT_ID && activeGrant(grant))
    .flatMap((grant) => ADMIN_ROLES.find((role) => role.id === grant.role)?.capabilities ?? []);

  return [...new Set(capabilities)];
}

export function personaCapabilities(
  persona: Persona,
  recipient: readonly Capability[],
): readonly Capability[] {
  switch (persona) {
    case PERSONAS.ADMIN:
      return Object.values(CAPABILITIES);
    case PERSONAS.SCOPED:
      return Object.values(CAPABILITIES).filter(
        (capability) =>
          capability !== CAPABILITIES.SETTINGS_READ &&
          capability !== CAPABILITIES.SETTINGS_WRITE &&
          capability !== CAPABILITIES.CAPTION_KEYS_WRITE &&
          capability !== CAPABILITIES.OPERATIONS_REPLAY &&
          capability !== CAPABILITIES.OPERATIONS_REBUILD &&
          capability !== CAPABILITIES.DIAGNOSTICS_READ &&
          capability !== CAPABILITIES.AI_POLICY_WRITE &&
          capability !== CAPABILITIES.AI_BUDGET_WRITE &&
          capability !== CAPABILITIES.AI_RUN_WRITE &&
          capability !== CAPABILITIES.AI_STOP &&
          capability !== CAPABILITIES.QUESTIONS_REVIEW &&
          capability !== CAPABILITIES.QUESTION_ANSWERS &&
          capability !== CAPABILITIES.DATASETS_WRITE,
      );
    case PERSONAS.ANNOUNCER:
      return [CAPABILITIES.PORTAL, CAPABILITIES.ANNOUNCEMENTS_READ, CAPABILITIES.ANNOUNCEMENTS_WRITE];
    case PERSONAS.CONTENT_REVIEWER:
      return [
        CAPABILITIES.PORTAL,
        CAPABILITIES.OVERVIEW_READ,
        CAPABILITIES.QUESTIONS_READ,
        CAPABILITIES.QUESTIONS_REVIEW,
        CAPABILITIES.QUESTION_ANSWERS,
        CAPABILITIES.DATASETS_READ,
        CAPABILITIES.AI_READ,
        CAPABILITIES.AUDIT_READ,
      ];
    case PERSONAS.DATA_STEWARD:
      return [
        CAPABILITIES.PORTAL,
        CAPABILITIES.OVERVIEW_READ,
        CAPABILITIES.DATASETS_READ,
        CAPABILITIES.DATASETS_WRITE,
        CAPABILITIES.QUESTIONS_READ,
        CAPABILITIES.AI_READ,
        CAPABILITIES.OPERATIONS_READ,
        CAPABILITIES.OPERATIONS_REBUILD,
        CAPABILITIES.AUDIT_READ,
      ];
    case PERSONAS.AI_OPERATOR:
      return [
        CAPABILITIES.PORTAL,
        CAPABILITIES.OVERVIEW_READ,
        CAPABILITIES.AI_READ,
        CAPABILITIES.DATASETS_READ,
        CAPABILITIES.AI_POLICY_WRITE,
        CAPABILITIES.AI_BUDGET_WRITE,
        CAPABILITIES.AI_RUN_WRITE,
        CAPABILITIES.AI_STOP,
      ];
    case PERSONAS.TECHNICAL:
      return [
        CAPABILITIES.PORTAL,
        CAPABILITIES.OPERATIONS_READ,
        CAPABILITIES.AI_READ,
        CAPABILITIES.AUDIT_READ,
        CAPABILITIES.DIAGNOSTICS_READ,
      ];
    case PERSONAS.REPLAYER:
      return [CAPABILITIES.PORTAL, CAPABILITIES.OPERATIONS_READ, CAPABILITIES.OPERATIONS_REPLAY];
    case PERSONAS.REBUILDER:
      return [CAPABILITIES.PORTAL, CAPABILITIES.OPERATIONS_READ, CAPABILITIES.OPERATIONS_REBUILD];
    case PERSONAS.OPERATOR:
      return [CAPABILITIES.PORTAL, CAPABILITIES.USERS_READ, CAPABILITIES.USERS_WRITE];
    case PERSONAS.AUDITOR:
      return [
        CAPABILITIES.PORTAL,
        CAPABILITIES.USERS_READ,
        CAPABILITIES.ACCESS_READ,
        CAPABILITIES.AUDIT_READ,
        CAPABILITIES.OVERVIEW_READ,
        CAPABILITIES.GOVERNANCE_READ,
        CAPABILITIES.PRIVACY_READ,
        CAPABILITIES.SETTINGS_READ,
        CAPABILITIES.ANNOUNCEMENTS_READ,
        CAPABILITIES.OPERATIONS_READ,
        CAPABILITIES.AI_READ,
        CAPABILITIES.QUESTIONS_READ,
        CAPABILITIES.DATASETS_READ,
      ];
    case PERSONAS.RECIPIENT:
      return recipient;
    case PERSONAS.NONE:
      return [];
  }
}

export function visibleUser(user: AdminUser, persona: Persona): boolean {
  return persona !== PERSONAS.SCOPED || user.scope === SCOPE_IDS.ACADEMY;
}

export function visibleScope(scope: ScopeId, persona: Persona): boolean {
  return (
    (persona !== PERSONAS.SCOPED && persona !== PERSONAS.CONTENT_REVIEWER) || scope === SCOPE_IDS.ACADEMY
  );
}

function validateAuthority(context: CommandContext): PreviewError | null {
  const { command, capabilities, persona, target, grant } = context;
  const isAccessWrite = command.kind === COMMANDS.GRANT || command.kind === COMMANDS.REVOKE;
  const required = isAccessWrite ? CAPABILITIES.ACCESS_WRITE : CAPABILITIES.USERS_WRITE;

  if (!capabilities.includes(required)) {
    return PREVIEW_ERRORS.FORBIDDEN;
  }
  if (!visibleScope(command.scope, persona) || (target && !visibleUser(target, persona))) {
    return PREVIEW_ERRORS.OUT_OF_SCOPE;
  }
  if (grant && !visibleScope(grant.scope, persona)) {
    return PREVIEW_ERRORS.OUT_OF_SCOPE;
  }
  return null;
}

function validateTarget(context: CommandContext): PreviewError | null {
  const { model, command, isProvisioning, target, grant } = context;
  if (!isProvisioning && !target) {
    return PREVIEW_ERRORS.INVALID_TARGET;
  }
  if (command.kind === COMMANDS.REVOKE && !grant) {
    return PREVIEW_ERRORS.INVALID_TARGET;
  }

  const removesRecoveryAccess =
    command.kind === COMMANDS.SUSPEND || (command.kind === COMMANDS.REVOKE && grant?.role === ROLE_IDS.ADMIN);
  if (command.userId === ACTOR_ID && removesRecoveryAccess) {
    return PREVIEW_ERRORS.LAST_ADMIN;
  }
  if (command.kind === COMMANDS.SUSPEND && target?.state !== ACCOUNT_STATES.ACTIVE) {
    return PREVIEW_ERRORS.INVALID_TARGET;
  }
  if (command.kind === COMMANDS.RESTORE && target?.state !== ACCOUNT_STATES.SUSPENDED) {
    return PREVIEW_ERRORS.INVALID_TARGET;
  }
  if (command.kind === COMMANDS.REVOKE_SESSION) {
    const session = model.sessions.find(
      (item) => item.id === command.sessionId && item.userId === command.userId && !item.revoked,
    );
    if (!session) {
      return PREVIEW_ERRORS.INVALID_TARGET;
    }
  }
  return null;
}

function validateProvisioning(context: CommandContext): PreviewError | null {
  const { model, command, isProvisioning } = context;
  if (!command.reason.trim()) {
    return PREVIEW_ERRORS.REQUIRED;
  }
  if (!isProvisioning) {
    return null;
  }
  if (!command.name.trim() || !command.email.trim()) {
    return PREVIEW_ERRORS.REQUIRED;
  }
  const email = command.email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    return PREVIEW_ERRORS.INVALID_EMAIL;
  }
  if (model.users.some((user) => user.email.toLowerCase() === email)) {
    return PREVIEW_ERRORS.DUPLICATE_EMAIL;
  }
  return null;
}

function validateGrant(context: CommandContext): PreviewError | null {
  const { model, command, capabilities, isProvisioning, target } = context;
  const isGrant = command.kind === COMMANDS.GRANT;
  if (!isGrant && !isProvisioning) {
    return null;
  }
  if (isGrant && (!command.role || target?.state !== ACCOUNT_STATES.ACTIVE)) {
    return PREVIEW_ERRORS.INVALID_TARGET;
  }
  if (!command.role) {
    return null;
  }
  if (!capabilities.includes(CAPABILITIES.ACCESS_WRITE)) {
    return PREVIEW_ERRORS.FORBIDDEN;
  }
  if (isGrant && command.userId === ACTOR_ID) {
    return PREVIEW_ERRORS.SELF_ESCALATION;
  }
  if (command.role === ROLE_IDS.ADMIN) {
    return PREVIEW_ERRORS.DELEGATION;
  }
  if (command.expiresAt !== null && command.expiresAt <= PREVIEW_NOW) {
    return PREVIEW_ERRORS.INVALID_TARGET;
  }
  const duplicate = model.grants.some(
    (grant) =>
      grant.userId === command.userId &&
      grant.role === command.role &&
      grant.scope === command.scope &&
      activeGrant(grant),
  );
  if (isGrant && duplicate) {
    return PREVIEW_ERRORS.DUPLICATE_GRANT;
  }
  return null;
}

function updateAccounts(context: CommandContext, userId: string): AdminUser[] {
  const { model, command, isProvisioning } = context;
  if (isProvisioning) {
    return [
      ...model.users,
      {
        id: userId,
        name: command.name.trim(),
        email: command.email.trim().toLowerCase(),
        scope: command.scope,
        state: ACCOUNT_STATES.INVITED,
        createdAt: PREVIEW_NOW,
      },
    ];
  }
  return model.users.map((user) => {
    if (user.id !== userId) {
      return user;
    }
    if (command.kind === COMMANDS.SUSPEND) {
      return { ...user, state: ACCOUNT_STATES.SUSPENDED };
    }
    if (command.kind === COMMANDS.RESTORE) {
      return { ...user, state: ACCOUNT_STATES.ACTIVE };
    }
    return user;
  });
}

function updateGrants(context: CommandContext, userId: string, sequence: number): AdminGrant[] {
  const { model, command, isProvisioning } = context;
  const grants = model.grants.map((grant) => {
    if (command.kind === COMMANDS.REVOKE && grant.id === command.grantId) {
      return { ...grant, revoked: true };
    }
    return grant;
  });
  if (!command.role || (!isProvisioning && command.kind !== COMMANDS.GRANT)) {
    return grants;
  }
  return [
    ...grants,
    {
      id: `grant-${sequence}`,
      userId,
      role: command.role,
      scope: command.scope,
      expiresAt: command.expiresAt,
      revoked: false,
    },
  ];
}

function commitCommand(context: CommandContext): PreviewModel {
  const { model, command, isProvisioning } = context;
  const sequence = model.sequence + 1;
  const revision = model.revision + 1;
  const userId = isProvisioning ? String(sequence) : command.userId;
  const changesAccess = command.kind !== COMMANDS.REVOKE_SESSION;

  return {
    ...model,
    sequence,
    revision,
    users: updateAccounts(context, userId),
    grants: updateGrants(context, userId, sequence),
    sessions: model.sessions.map((session) => {
      const revoke =
        session.userId === userId &&
        (command.kind === COMMANDS.SUSPEND ||
          (command.kind === COMMANDS.REVOKE_SESSION && session.id === command.sessionId));
      return revoke ? { ...session, revoked: true } : session;
    }),
    audit: [
      {
        id: `audit-${sequence}`,
        kind: command.kind,
        userId,
        reason: command.reason.trim(),
        at: PREVIEW_NOW,
        scope: command.scope,
      },
      ...model.audit,
    ],
    events: changesAccess ? [...model.events, { id: `event-${sequence}`, userId, revision }] : model.events,
  };
}

// Commit the account, grant, audit and event together so failed scenarios cannot leave partial fixtures.
export function applyPreviewCommand(
  model: PreviewModel,
  command: PreviewCommand,
  persona: Persona,
  outcome: Outcome,
): PreviewResult {
  const context: CommandContext = {
    model,
    command,
    persona,
    capabilities: personaCapabilities(persona, recipientCapabilities(model)),
    isProvisioning: command.kind === COMMANDS.CREATE || command.kind === COMMANDS.INVITE,
    target: model.users.find((user) => user.id === command.userId),
    grant: model.grants.find(
      (grant) => grant.id === command.grantId && grant.userId === command.userId && activeGrant(grant),
    ),
  };
  const error =
    validateAuthority(context) ??
    validateTarget(context) ??
    validateProvisioning(context) ??
    validateGrant(context);

  if (error) {
    return { ok: false, error };
  }
  if (outcome !== OUTCOMES.SUCCESS) {
    return { ok: false, error: outcome };
  }
  return { ok: true, model: commitCommand(context) };
}
