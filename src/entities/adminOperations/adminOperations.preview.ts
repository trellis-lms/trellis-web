import {
  CAPABILITIES,
  OUTCOMES,
  PREVIEW_ERRORS,
  PREVIEW_NOW,
} from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleScope } from "@/entities/identityAdmin/identityAdmin.preview";
import {
  EVENT_STATES,
  JOB_STATES,
  JOB_STEPS,
  OPERATIONS_ERRORS,
  OPERATIONS_PROGRESS,
  RECOVERY_AUDIT_ACTIONS,
  RECOVERY_KINDS,
} from "./adminOperations.constants";
import type {
  JobTransition,
  OperationsActor,
  OperationsError,
  OperationsModel,
  OperationsResult,
  RecoveryJob,
  RecoveryKind,
  RecoveryRequest,
} from "./adminOperations.types";

export function recoveryCapability(kind: RecoveryKind) {
  return kind === RECOVERY_KINDS.REPLAY ? CAPABILITIES.OPERATIONS_REPLAY : CAPABILITIES.OPERATIONS_REBUILD;
}

export function activeRecovery(job: RecoveryJob): boolean {
  return job.state === JOB_STATES.QUEUED || job.state === JOB_STATES.RUNNING;
}

function actorError(
  actor: OperationsActor,
  kind: RecoveryKind,
  reason: string,
  confirmed: boolean,
): OperationsError | null {
  if (!actor.can(CAPABILITIES.OPERATIONS_READ) || !actor.can(recoveryCapability(kind))) {
    return PREVIEW_ERRORS.FORBIDDEN;
  }
  if (!reason.trim()) {
    return PREVIEW_ERRORS.REQUIRED;
  }
  if (!confirmed) {
    return OPERATIONS_ERRORS.CONFIRM;
  }
  return null;
}

export function queueRecovery(
  model: OperationsModel,
  request: RecoveryRequest,
  actor: OperationsActor,
): OperationsResult {
  const error = actorError(actor, request.kind, request.reason, request.confirmed);
  if (error) {
    return { ok: false, error };
  }
  const target =
    request.kind === RECOVERY_KINDS.REPLAY
      ? model.events.find((item) => item.id === request.target)
      : model.projections.find((item) => item.id === request.target);
  if (!target || !visibleScope(target.scope, actor.persona)) {
    return { ok: false, error: PREVIEW_ERRORS.INVALID_TARGET };
  }
  if (model.jobs.some((job) => job.target === target.id && activeRecovery(job))) {
    return { ok: false, error: OPERATIONS_ERRORS.BUSY };
  }
  if ("supportedAction" in target && request.kind !== target.supportedAction) {
    return { ok: false, error: OPERATIONS_ERRORS.STATE };
  }
  if (request.kind === RECOVERY_KINDS.REPLAY) {
    const event = model.events.find((item) => item.id === target.id);
    if (event?.state === EVENT_STATES.DELIVERED) {
      return { ok: false, error: OPERATIONS_ERRORS.DUPLICATE };
    }
    if (event?.state !== EVENT_STATES.DEAD) {
      return { ok: false, error: OPERATIONS_ERRORS.STATE };
    }
  }
  if (actor.outcome !== OUTCOMES.SUCCESS) {
    return { ok: false, error: actor.outcome };
  }
  const sequence = model.sequence + 1;
  const job: RecoveryJob = {
    feature: target.feature,
    id: `job-${sequence}`,
    kind: request.kind,
    target: target.id,
    scope: target.scope,
    state: JOB_STATES.QUEUED,
    progress: OPERATIONS_PROGRESS.QUEUED,
    reason: request.reason.trim(),
    correlationId:
      request.kind === RECOVERY_KINDS.REPLAY
        ? (model.events.find((item) => item.id === target.id)?.correlationId ?? target.id)
        : `trace-recovery-${sequence}`,
    createdAt: PREVIEW_NOW,
    startedAt: null,
    finishedAt: null,
  };
  return {
    ok: true,
    jobId: job.id,
    model: {
      ...model,
      sequence,
      jobs: [job, ...model.jobs],
      events: model.events.map((event) =>
        event.id === target.id && request.kind === RECOVERY_KINDS.REPLAY
          ? { ...event, state: EVENT_STATES.RECOVERING }
          : event,
      ),
      audit: [
        {
          id: `recovery-audit-${sequence}`,
          action: RECOVERY_AUDIT_ACTIONS.QUEUE,
          target: job.id,
          scope: target.scope,
          reason: request.reason.trim(),
          at: PREVIEW_NOW,
          correlationId: job.correlationId,
        },
        ...model.audit,
      ],
    },
  };
}

export function transitionRecoveryJob(
  model: OperationsModel,
  command: JobTransition,
  actor: OperationsActor,
): OperationsResult {
  const job = model.jobs.find((item) => item.id === command.jobId);
  if (!job || !visibleScope(job.scope, actor.persona)) {
    return { ok: false, error: PREVIEW_ERRORS.INVALID_TARGET };
  }
  const error = actorError(actor, job.kind, command.reason, command.confirmed);
  if (error) {
    return { ok: false, error };
  }
  const starting = command.step === JOB_STEPS.START;
  if ((starting && job.state !== JOB_STATES.QUEUED) || (!starting && job.state !== JOB_STATES.RUNNING)) {
    return { ok: false, error: OPERATIONS_ERRORS.STATE };
  }
  if (actor.outcome !== OUTCOMES.SUCCESS) {
    return { ok: false, error: actor.outcome };
  }
  const success = command.step === JOB_STEPS.SUCCEED;
  const sequence = model.sequence + 1;
  const updated: RecoveryJob = {
    ...job,
    state: starting ? JOB_STATES.RUNNING : success ? JOB_STATES.SUCCEEDED : JOB_STATES.FAILED,
    progress: starting || !success ? OPERATIONS_PROGRESS.RUNNING : OPERATIONS_PROGRESS.COMPLETE,
    startedAt: job.startedAt ?? PREVIEW_NOW,
    finishedAt: starting ? null : PREVIEW_NOW,
  };
  return {
    ok: true,
    jobId: job.id,
    model: {
      ...model,
      sequence,
      jobs: model.jobs.map((item) => (item.id === job.id ? updated : item)),
      events: model.events.map((event) =>
        event.id === job.target && job.kind === RECOVERY_KINDS.REPLAY && !starting
          ? {
              ...event,
              state: success ? EVENT_STATES.DELIVERED : EVENT_STATES.DEAD,
              attempts: event.attempts + 1,
              error: success ? null : event.error,
            }
          : event,
      ),
      projections: model.projections.map((projection) => {
        if (projection.id !== job.target || starting || !success) {
          return projection;
        }
        return {
          ...projection,
          indexedRevision: projection.revision,
          updatedAt: PREVIEW_NOW,
        };
      }),
      audit: [
        {
          id: `recovery-audit-${sequence}`,
          action: command.step,
          target: job.id,
          scope: job.scope,
          reason: command.reason.trim(),
          at: PREVIEW_NOW,
          correlationId: job.correlationId,
        },
        ...model.audit,
      ],
    },
  };
}
