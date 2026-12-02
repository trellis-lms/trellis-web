import {
  CAPABILITIES,
  OUTCOMES,
  PREVIEW_NOW,
  SCOPE_IDS,
} from "@/entities/identityAdmin/identityAdmin.constants";
import { visibleScope } from "@/entities/identityAdmin/identityAdmin.preview";
import {
  AI_ACTIONS,
  AI_CREDENTIAL_REFS,
  AI_ERRORS,
  AI_LEDGER_STATES,
  AI_MAX_ATTEMPTS,
  AI_MAX_BUDGET_CENTS,
  AI_MODEL_IDS,
  AI_PROVIDER_STATES,
  AI_RUN_STATES,
  AI_SAMPLE_RESERVATION,
  AI_SAMPLE_SETTLEMENT,
  AI_TIMELINE_STEPS,
  AI_TOOL_NAMES,
  AI_WORKLOADS,
} from "./adminAi.constants";
import { AI_DRAFT_OUTPUT } from "./adminAi.fixtures";
import type {
  AiActor,
  AiBudget,
  AiCommand,
  AiError,
  AiModel,
  AiResult,
  AiRun,
  AiUsageEntry,
} from "./adminAi.types";

export function aiBudgetTotals(model: AiModel, budgetId: string) {
  return model.usage
    .filter((item) => item.budgetId === budgetId)
    .reduce(
      (total, item) => ({
        spentCents: total.spentCents + (item.actualCents ?? 0),
        reservedCents: total.reservedCents + item.reservedCents,
        usedUnits: total.usedUnits + (item.actualUnits ?? 0),
        reservedUnits: total.reservedUnits + item.reservedUnits,
      }),
      { spentCents: 0, reservedCents: 0, usedUnits: 0, reservedUnits: 0 },
    );
}

export function aiCommandCapability(kind: AiCommand["kind"]) {
  switch (kind) {
    case AI_ACTIONS.POLICY:
    case AI_ACTIONS.TEST:
      return CAPABILITIES.AI_POLICY_WRITE;
    case AI_ACTIONS.BUDGET:
    case AI_ACTIONS.RECONCILE:
      return CAPABILITIES.AI_BUDGET_WRITE;
    case AI_ACTIONS.PAUSE:
    case AI_ACTIONS.RESUME:
      return CAPABILITIES.AI_STOP;
    default:
      return CAPABILITIES.AI_RUN_WRITE;
  }
}

export function activeAiRun(run: AiRun): boolean {
  return run.state === AI_RUN_STATES.QUEUED || run.state === AI_RUN_STATES.RUNNING;
}

function availableForRun(model: AiModel, run: AiRun, reserve: boolean): AiError | null {
  if (model.paused) {
    return AI_ERRORS.PAUSED;
  }
  const provider = model.providers.find((item) => item.id === run.providerId);
  if (
    !provider ||
    provider.state !== AI_PROVIDER_STATES.READY ||
    !provider.allowedModels.includes(run.modelId)
  ) {
    return AI_ERRORS.PROVIDER;
  }
  const budget = model.budgets.find((item) => item.id === run.budgetId && item.scope === run.scope);
  if (!budget) {
    return AI_ERRORS.NOT_FOUND;
  }
  const totals = aiBudgetTotals(model, budget.id);
  if (!reserve) {
    const held = model.usage.find(
      (entry) => entry.runId === run.id && entry.state === AI_LEDGER_STATES.PENDING,
    );
    if (
      !held ||
      held.reservedCents < AI_SAMPLE_RESERVATION.CENTS ||
      held.reservedUnits < AI_SAMPLE_RESERVATION.UNITS
    ) {
      return AI_ERRORS.LIMIT;
    }
  }
  const additionalCents = reserve ? AI_SAMPLE_RESERVATION.CENTS : 0;
  const additionalUnits = reserve ? AI_SAMPLE_RESERVATION.UNITS : 0;
  if (
    AI_SAMPLE_RESERVATION.CENTS > budget.perRunLimitCents ||
    totals.spentCents + totals.reservedCents + additionalCents > budget.monthlyLimitCents
  ) {
    return AI_ERRORS.LIMIT;
  }
  if (totals.usedUnits + totals.reservedUnits + additionalUnits > budget.monthlyUnitLimit) {
    return AI_ERRORS.QUOTA;
  }
  return null;
}

function validBudget(
  model: AiModel,
  current: AiBudget,
  command: Extract<AiCommand, { kind: typeof AI_ACTIONS.BUDGET }>,
): AiError | null {
  if (current.revision !== command.expectedRevision) {
    return AI_ERRORS.CONFLICT;
  }
  const values = [command.monthlyLimitCents, command.perRunLimitCents, command.monthlyUnitLimit];
  if (
    values.some((value) => !Number.isSafeInteger(value) || value < 0) ||
    command.monthlyLimitCents > AI_MAX_BUDGET_CENTS ||
    command.perRunLimitCents > command.monthlyLimitCents
  ) {
    return AI_ERRORS.INVALID;
  }
  const totals = aiBudgetTotals(model, current.id);
  if (
    command.monthlyLimitCents < totals.spentCents + totals.reservedCents ||
    command.monthlyUnitLimit < totals.usedUnits + totals.reservedUnits
  ) {
    return AI_ERRORS.LIMIT;
  }
  return null;
}

function validateAiCommand(model: AiModel, command: AiCommand, actor: AiActor): AiError | null {
  if (!actor.can(CAPABILITIES.AI_READ) || !actor.can(aiCommandCapability(command.kind))) {
    return AI_ERRORS.FORBIDDEN;
  }
  if (!command.reason.trim() || !command.confirmed) {
    return AI_ERRORS.REQUIRED;
  }
  if (command.kind === AI_ACTIONS.PAUSE || command.kind === AI_ACTIONS.RESUME) {
    if (!visibleScope(SCOPE_IDS.GLOBAL, actor.persona)) {
      return AI_ERRORS.NOT_FOUND;
    }
    if (command.expectedRevision !== model.controlRevision) {
      return AI_ERRORS.CONFLICT;
    }
    return model.paused === (command.kind === AI_ACTIONS.PAUSE) ? AI_ERRORS.STATE : null;
  }
  if (command.kind === AI_ACTIONS.POLICY || command.kind === AI_ACTIONS.TEST) {
    const provider = model.providers.find((item) => item.id === command.providerId);
    if (!provider || !visibleScope(provider.scope, actor.persona)) {
      return AI_ERRORS.NOT_FOUND;
    }
    if (command.kind === AI_ACTIONS.TEST) {
      return null;
    }
    if (provider.revision !== command.expectedRevision) {
      return AI_ERRORS.CONFLICT;
    }
    const allowed = command.allowedModels;
    if (
      !allowed.length ||
      new Set(allowed).size !== allowed.length ||
      !allowed.includes(command.primaryModel) ||
      allowed.some(
        (id) => !Object.values(AI_MODEL_IDS).includes(id) || !provider.supportedModels.includes(id),
      ) ||
      !Object.values(AI_CREDENTIAL_REFS).includes(command.credentialRef)
    ) {
      return AI_ERRORS.INVALID;
    }
    return null;
  }
  if (command.kind === AI_ACTIONS.BUDGET) {
    const budget = model.budgets.find((item) => item.id === command.budgetId);
    return !budget || !visibleScope(budget.scope, actor.persona)
      ? AI_ERRORS.NOT_FOUND
      : validBudget(model, budget, command);
  }
  if (!("runId" in command)) {
    return AI_ERRORS.INVALID;
  }
  const run = model.runs.find((item) => item.id === command.runId);
  if (!run || !visibleScope(run.scope, actor.persona)) {
    return AI_ERRORS.NOT_FOUND;
  }
  if (
    (command.kind === AI_ACTIONS.RETRY ||
      command.kind === AI_ACTIONS.START ||
      command.kind === AI_ACTIONS.COMPLETE) &&
    !actor.canUseSource(run.datasetId, run.datasetVersion, run.scope)
  ) {
    return AI_ERRORS.SOURCE;
  }
  const usage = model.usage.find((item) => item.runId === run.id);
  switch (command.kind) {
    case AI_ACTIONS.RETRY: {
      if (run.state !== AI_RUN_STATES.FAILED && run.state !== AI_RUN_STATES.CANCELLED) {
        return AI_ERRORS.STATE;
      }
      if (!usage || usage.state === AI_LEDGER_STATES.PENDING) {
        return AI_ERRORS.STATE;
      }
      const rootId = run.parentRunId ?? run.id;
      const family = model.runs.filter((item) => item.id === rootId || item.parentRunId === rootId);
      if (family.some((item) => activeAiRun(item) || item.state === AI_RUN_STATES.COMPLETED)) {
        return AI_ERRORS.DUPLICATE;
      }
      if (Math.max(...family.map((item) => item.attempt)) >= AI_MAX_ATTEMPTS) {
        return AI_ERRORS.RETRIES;
      }
      return availableForRun(model, run, true);
    }
    case AI_ACTIONS.CANCEL:
      return activeAiRun(run) ? null : AI_ERRORS.STATE;
    case AI_ACTIONS.START:
      return run.state === AI_RUN_STATES.QUEUED ? availableForRun(model, run, false) : AI_ERRORS.STATE;
    case AI_ACTIONS.COMPLETE:
    case AI_ACTIONS.FAIL:
      return run.state === AI_RUN_STATES.RUNNING ? null : AI_ERRORS.STATE;
    case AI_ACTIONS.RECONCILE:
      return run.state === AI_RUN_STATES.CANCELLED && usage?.state === AI_LEDGER_STATES.PENDING
        ? null
        : AI_ERRORS.STATE;
  }
}

function settleUsage(entry: AiUsageEntry, cents: number, units: number): AiUsageEntry {
  return {
    ...entry,
    state: AI_LEDGER_STATES.RECONCILED,
    reservedCents: 0,
    reservedUnits: 0,
    actualCents: cents,
    actualUnits: units,
    at: PREVIEW_NOW,
  };
}

export function applyAiCommand(model: AiModel, command: AiCommand, actor: AiActor): AiResult {
  const error = validateAiCommand(model, command, actor);
  if (error) {
    return { ok: false, error };
  }
  if (actor.outcome !== OUTCOMES.SUCCESS) {
    return { ok: false, error: actor.outcome === OUTCOMES.CONFLICT ? AI_ERRORS.CONFLICT : AI_ERRORS.FAILURE };
  }
  const sequence = model.sequence + 1;
  const target =
    "providerId" in command
      ? command.providerId
      : "budgetId" in command
        ? command.budgetId
        : "runId" in command
          ? command.runId
          : SCOPE_IDS.GLOBAL;
  const run = model.runs.find((item) => item.id === target);
  const scope = run?.scope ?? model.budgets.find((item) => item.id === target)?.scope ?? SCOPE_IDS.GLOBAL;
  const next: AiModel = {
    ...model,
    sequence,
    audit: [
      {
        id: `ai-audit-${sequence}`,
        action: command.kind,
        target,
        scope,
        reason: command.reason.trim(),
        at: PREVIEW_NOW,
        correlationId: run?.correlationId ?? `ai-change-${sequence}`,
      },
      ...model.audit,
    ],
  };
  switch (command.kind) {
    case AI_ACTIONS.POLICY:
      next.providers = model.providers.map((item) =>
        item.id === command.providerId
          ? {
              ...item,
              allowedModels: [...command.allowedModels],
              primaryModel: command.primaryModel,
              credentialRef: command.credentialRef,
              revision: item.revision + 1,
              history: [
                ...item.history,
                {
                  revision: item.revision + 1,
                  allowedModels: [...command.allowedModels],
                  primaryModel: command.primaryModel,
                  reason: command.reason.trim(),
                  at: PREVIEW_NOW,
                },
              ],
            }
          : item,
      );
      break;
    case AI_ACTIONS.TEST:
      next.providers = model.providers.map((item) =>
        item.id === command.providerId
          ? { ...item, state: AI_PROVIDER_STATES.READY, checkedAt: PREVIEW_NOW }
          : item,
      );
      break;
    case AI_ACTIONS.BUDGET:
      next.budgets = model.budgets.map((item) =>
        item.id === command.budgetId
          ? {
              ...item,
              monthlyLimitCents: command.monthlyLimitCents,
              perRunLimitCents: command.perRunLimitCents,
              monthlyUnitLimit: command.monthlyUnitLimit,
              revision: item.revision + 1,
            }
          : item,
      );
      break;
    case AI_ACTIONS.PAUSE:
    case AI_ACTIONS.RESUME:
      next.paused = command.kind === AI_ACTIONS.PAUSE;
      next.controlRevision += 1;
      break;
    case AI_ACTIONS.RETRY: {
      if (!run) {
        return { ok: false, error: AI_ERRORS.NOT_FOUND };
      }
      const rootId = run.parentRunId ?? run.id;
      const attempt =
        Math.max(
          ...model.runs
            .filter((item) => item.id === rootId || item.parentRunId === rootId)
            .map((item) => item.attempt),
        ) + 1;
      const id = `ai-run-${sequence}`;
      const retry: AiRun = {
        ...run,
        id,
        state: AI_RUN_STATES.QUEUED,
        parentRunId: rootId,
        attempt,
        createdAt: PREVIEW_NOW,
        startedAt: null,
        finishedAt: null,
        output: null,
        toolCalls: [],
        timeline: [{ step: AI_TIMELINE_STEPS.REQUESTED, at: PREVIEW_NOW }],
      };
      next.runs = [retry, ...model.runs];
      next.usage = [
        {
          id: `ai-usage-${sequence}`,
          runId: id,
          budgetId: run.budgetId,
          providerId: run.providerId,
          scope: run.scope,
          workload: run.workload,
          state: AI_LEDGER_STATES.PENDING,
          reservedCents: AI_SAMPLE_RESERVATION.CENTS,
          reservedUnits: AI_SAMPLE_RESERVATION.UNITS,
          actualCents: null,
          actualUnits: null,
          at: PREVIEW_NOW,
        },
        ...model.usage,
      ];
      return { ok: true, model: next, runId: id };
    }
    default:
      if (!run) {
        return { ok: false, error: AI_ERRORS.NOT_FOUND };
      }
      next.runs = model.runs.map((item) => {
        if (item.id !== run.id || command.kind === AI_ACTIONS.RECONCILE) {
          return item;
        }
        const starting = command.kind === AI_ACTIONS.START;
        const completed = command.kind === AI_ACTIONS.COMPLETE;
        const cancelled = command.kind === AI_ACTIONS.CANCEL;
        return {
          ...item,
          state: starting
            ? AI_RUN_STATES.RUNNING
            : completed
              ? AI_RUN_STATES.COMPLETED
              : cancelled
                ? AI_RUN_STATES.CANCELLED
                : AI_RUN_STATES.FAILED,
          startedAt: starting ? PREVIEW_NOW : item.startedAt,
          finishedAt: starting ? null : PREVIEW_NOW,
          output: completed
            ? item.workload === AI_WORKLOADS.QUESTIONS
              ? AI_DRAFT_OUTPUT
              : "Draft summary: learners should check the library schedule and use the approved reading materials."
            : null,
          toolCalls: starting
            ? []
            : [
                {
                  name: AI_TOOL_NAMES.SOURCE,
                  completed,
                  evidence: completed
                    ? "Approved sample document reference; content details withheld."
                    : "No approved result was registered.",
                },
              ],
          timeline: [
            ...item.timeline,
            {
              step: starting
                ? AI_TIMELINE_STEPS.STARTED
                : cancelled
                  ? AI_TIMELINE_STEPS.CANCELLED
                  : AI_TIMELINE_STEPS.FINISHED,
              at: PREVIEW_NOW,
            },
          ],
        };
      });
      if (
        command.kind === AI_ACTIONS.START ||
        (command.kind === AI_ACTIONS.CANCEL && run.state === AI_RUN_STATES.RUNNING)
      ) {
        break;
      }
      next.usage = model.usage.map((entry) => {
        if (entry.runId !== run.id) {
          return entry;
        }
        if (command.kind === AI_ACTIONS.CANCEL) {
          return settleUsage(entry, 0, 0);
        }
        if (command.kind === AI_ACTIONS.RECONCILE) {
          return settleUsage(
            entry,
            AI_SAMPLE_SETTLEMENT.CANCELLED_CENTS,
            AI_SAMPLE_SETTLEMENT.CANCELLED_UNITS,
          );
        }
        return command.kind === AI_ACTIONS.COMPLETE
          ? settleUsage(entry, AI_SAMPLE_SETTLEMENT.COMPLETE_CENTS, AI_SAMPLE_SETTLEMENT.COMPLETE_UNITS)
          : settleUsage(entry, AI_SAMPLE_SETTLEMENT.FAILED_CENTS, AI_SAMPLE_SETTLEMENT.FAILED_UNITS);
      });
  }
  return { ok: true, model: next, ...(run ? { runId: run.id } : {}) };
}
