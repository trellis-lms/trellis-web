import type { Capability, Outcome, Persona, ScopeId } from "@/entities/identityAdmin/identityAdmin.types";
import type {
  AI_ACTIONS,
  AI_CREDENTIAL_REFS,
  AI_ERRORS,
  AI_LEDGER_STATES,
  AI_MODEL_IDS,
  AI_PROVIDER_STATES,
  AI_RUN_STATES,
  AI_TIMELINE_STEPS,
  AI_TOOL_NAMES,
  AI_WORKLOADS,
} from "./adminAi.constants";
export type AiModelId = (typeof AI_MODEL_IDS)[keyof typeof AI_MODEL_IDS];
export type AiCredentialRef = (typeof AI_CREDENTIAL_REFS)[keyof typeof AI_CREDENTIAL_REFS];
export type AiProviderState = (typeof AI_PROVIDER_STATES)[keyof typeof AI_PROVIDER_STATES];
export type AiRunState = (typeof AI_RUN_STATES)[keyof typeof AI_RUN_STATES];
export type AiWorkload = (typeof AI_WORKLOADS)[keyof typeof AI_WORKLOADS];
export type AiAction = (typeof AI_ACTIONS)[keyof typeof AI_ACTIONS];
export type AiError = (typeof AI_ERRORS)[keyof typeof AI_ERRORS];
export type AiPolicyVersion = {
  revision: number;
  allowedModels: AiModelId[];
  primaryModel: AiModelId;
  reason: string;
  at: string;
};
export type AiProvider = {
  id: string;
  name: string;
  scope: ScopeId;
  state: AiProviderState;
  supportedModels: AiModelId[];
  allowedModels: AiModelId[];
  primaryModel: AiModelId;
  credentialRef: AiCredentialRef;
  revision: number;
  checkedAt: string | null;
  history: AiPolicyVersion[];
};
export type AiBudget = {
  id: string;
  name: string;
  scope: ScopeId;
  monthlyLimitCents: number;
  perRunLimitCents: number;
  monthlyUnitLimit: number;
  revision: number;
};
export type AiToolCall = {
  name: (typeof AI_TOOL_NAMES)[keyof typeof AI_TOOL_NAMES];
  completed: boolean;
  evidence: string;
};
export type AiRun = {
  id: string;
  title: string;
  scope: ScopeId;
  workload: AiWorkload;
  providerId: string;
  modelId: AiModelId;
  budgetId: string;
  datasetId: string;
  datasetVersion: number;
  state: AiRunState;
  attempt: number;
  parentRunId: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  correlationId: string;
  promptVersion: number;
  toolVersion: number;
  output: string | null;
  toolCalls: AiToolCall[];
  timeline: { step: (typeof AI_TIMELINE_STEPS)[keyof typeof AI_TIMELINE_STEPS]; at: string }[];
};
export type AiUsageEntry = {
  id: string;
  runId: string;
  budgetId: string;
  providerId: string;
  scope: ScopeId;
  workload: AiWorkload;
  state: (typeof AI_LEDGER_STATES)[keyof typeof AI_LEDGER_STATES];
  reservedCents: number;
  reservedUnits: number;
  actualCents: number | null;
  actualUnits: number | null;
  at: string;
};
export type AiAudit = {
  id: string;
  action: AiAction;
  target: string;
  scope: ScopeId;
  reason: string;
  at: string;
  correlationId: string;
};
export type AiModel = {
  providers: AiProvider[];
  budgets: AiBudget[];
  runs: AiRun[];
  usage: AiUsageEntry[];
  audit: AiAudit[];
  paused: boolean;
  controlRevision: number;
  sequence: number;
};
type AiCommandBase = { reason: string; confirmed: boolean };
export type AiCommand = AiCommandBase &
  (
    | {
        kind: typeof AI_ACTIONS.POLICY;
        providerId: string;
        allowedModels: AiModelId[];
        primaryModel: AiModelId;
        credentialRef: AiCredentialRef;
        expectedRevision: number;
      }
    | {
        kind: typeof AI_ACTIONS.BUDGET;
        budgetId: string;
        monthlyLimitCents: number;
        perRunLimitCents: number;
        monthlyUnitLimit: number;
        expectedRevision: number;
      }
    | { kind: typeof AI_ACTIONS.TEST; providerId: string }
    | { kind: typeof AI_ACTIONS.PAUSE | typeof AI_ACTIONS.RESUME; expectedRevision: number }
    | {
        kind:
          | typeof AI_ACTIONS.RETRY
          | typeof AI_ACTIONS.CANCEL
          | typeof AI_ACTIONS.START
          | typeof AI_ACTIONS.COMPLETE
          | typeof AI_ACTIONS.FAIL
          | typeof AI_ACTIONS.RECONCILE;
        runId: string;
      }
  );
export type AiActor = {
  canUseSource: (datasetId: string, version: number, scope: ScopeId) => boolean;
  persona: Persona;
  can: (capability: Capability) => boolean;
  outcome: Outcome;
};
export type AiResult = { ok: true; model: AiModel; runId?: string } | { ok: false; error: AiError };
