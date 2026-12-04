import type {
  ACCOUNT_STATES,
  CAPABILITIES,
  COMMANDS,
  CONNECTIONS,
  OUTCOMES,
  PERSONAS,
  PREVIEW_ERRORS,
  ROLE_IDS,
  SCOPE_IDS,
} from "./identityAdmin.constants";

export type AccountState = (typeof ACCOUNT_STATES)[keyof typeof ACCOUNT_STATES];
export type RoleId = (typeof ROLE_IDS)[keyof typeof ROLE_IDS];
export type ScopeId = (typeof SCOPE_IDS)[keyof typeof SCOPE_IDS];
export type Capability = (typeof CAPABILITIES)[keyof typeof CAPABILITIES];
export type Persona = (typeof PERSONAS)[keyof typeof PERSONAS];
export type CommandKind = (typeof COMMANDS)[keyof typeof COMMANDS];
export type Outcome = (typeof OUTCOMES)[keyof typeof OUTCOMES];
export type Connection = (typeof CONNECTIONS)[keyof typeof CONNECTIONS];
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  state: AccountState;
  scope: ScopeId;
  createdAt: string;
};
export type AdminGrant = {
  id: string;
  userId: string;
  role: RoleId;
  scope: ScopeId;
  expiresAt: string | null;
  revoked: boolean;
};
export type AdminSession = {
  id: string;
  userId: string;
  device: string;
  lastActiveAt: string;
  revoked: boolean;
};
export type AdminRole = { id: RoleId; capabilities: readonly Capability[] };
export type AdminAudit = {
  id: string;
  kind: CommandKind;
  userId: string;
  reason: string;
  at: string;
  scope: ScopeId;
};
export type AccessEvent = { id: string; userId: string; revision: number };
export type PreviewModel = {
  users: AdminUser[];
  grants: AdminGrant[];
  sessions: AdminSession[];
  audit: AdminAudit[];
  events: AccessEvent[];
  sequence: number;
  revision: number;
};
export type PreviewCommand = {
  kind: CommandKind;
  userId: string;
  grantId?: string;
  sessionId?: string;
  name: string;
  email: string;
  role: RoleId | null;
  scope: ScopeId;
  expiresAt: string | null;
  reason: string;
};
export type PreviewError = (typeof PREVIEW_ERRORS)[keyof typeof PREVIEW_ERRORS];
export type PreviewResult = { ok: true; model: PreviewModel } | { ok: false; error: PreviewError };
