import type {
  Capability,
  Outcome,
  Persona,
  PreviewError,
  ScopeId,
} from "@/entities/identityAdmin/identityAdmin.types";
import type {
  EVENT_STATES,
  HEALTH_STATES,
  JOB_STATES,
  JOB_STEPS,
  OPERATIONS_ERRORS,
  OPERATIONS_VIEWS,
  RECOVERY_AUDIT_ACTIONS,
  RECOVERY_KINDS,
  OPERATIONS_FEATURES,
} from "./adminOperations.constants";

export type EventState = (typeof EVENT_STATES)[keyof typeof EVENT_STATES];
export type OperationsFeature = (typeof OPERATIONS_FEATURES)[keyof typeof OPERATIONS_FEATURES];
export type JobState = (typeof JOB_STATES)[keyof typeof JOB_STATES];
export type JobStep = (typeof JOB_STEPS)[keyof typeof JOB_STEPS];
export type RecoveryKind = (typeof RECOVERY_KINDS)[keyof typeof RECOVERY_KINDS];
export type HealthState = (typeof HEALTH_STATES)[keyof typeof HEALTH_STATES];
export type OperationsView = (typeof OPERATIONS_VIEWS)[keyof typeof OPERATIONS_VIEWS];
export type OperationsError = PreviewError | (typeof OPERATIONS_ERRORS)[keyof typeof OPERATIONS_ERRORS];
export type OperationEvent = {
  feature: OperationsFeature;
  id: string;
  type: string;
  correlationId: string;
  scope: ScopeId;
  state: EventState;
  attempts: number;
  at: string;
  consumer: string;
  error: string | null;
  payload: Readonly<Record<string, string>>;
};
export type RecoveryJob = {
  feature: OperationsFeature;
  id: string;
  kind: RecoveryKind;
  target: string;
  scope: ScopeId;
  state: JobState;
  progress: number;
  reason: string;
  correlationId: string;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};
export type Projection = {
  feature: OperationsFeature;
  supportedAction: RecoveryKind;
  id: string;
  name: string;
  scope: ScopeId;
  revision: number;
  indexedRevision: number;
  updatedAt: string;
};
export type WorkerHealth = {
  feature: OperationsFeature;
  id: string;
  name: string;
  scope: ScopeId;
  state: HealthState;
  lag: number | null;
  heartbeat: string | null;
};
export type RecoveryAudit = {
  id: string;
  action: (typeof RECOVERY_AUDIT_ACTIONS)[keyof typeof RECOVERY_AUDIT_ACTIONS];
  target: string;
  scope: ScopeId;
  reason: string;
  at: string;
  correlationId: string;
};
export type OperationsModel = {
  events: OperationEvent[];
  jobs: RecoveryJob[];
  projections: Projection[];
  workers: WorkerHealth[];
  audit: RecoveryAudit[];
  sequence: number;
};
export type RecoveryRequest = { kind: RecoveryKind; target: string; reason: string; confirmed: boolean };
export type JobTransition = { jobId: string; step: JobStep; reason: string; confirmed: boolean };
export type OperationsActor = {
  persona: Persona;
  can: (capability: Capability) => boolean;
  outcome: Outcome;
};
export type OperationsResult =
  { ok: true; model: OperationsModel; jobId: string } | { ok: false; error: OperationsError };
