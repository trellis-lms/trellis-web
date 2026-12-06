import { prepTasks, courseStudySessions, isPrepTask } from "./examPrep.tasks";
import {
  PREP_ACTIONS as A,
  PREP_ERRORS as E,
  PREP_LIMITS as L,
  PREP_IDS,
  PREP_TASK_STATES as S,
  PREP_TASK_KINDS as K,
  PREP_PURPOSES as P,
} from "./examPrep.constants";
import type {
  PrepModels,
  PrepCommand,
  PrepInput,
  PrepResult,
  ExamGoal,
  PrepTask,
  PrepOutcome,
} from "./examPrep.types";
import { examInstant, localDate } from "./examPrep.time";
import { originItems, goalReadable, goalItem, sealPrepItems } from "./examPrep.sources";
import { scheduleGoal } from "./examPrep.scheduler";
import { createPrepPractice, mockSelection } from "./examPrep.practice";
import { prepEvidence, questionEvidence } from "./examPrep.evidence";
import { PACK_ITEM_KINDS as I } from "../studyPacks/studyPack.constants";
import { packItemKey } from "../studyPacks/studyPack.sources";
import { ATTEMPT_STATES } from "../assessment/assessmentRuntime.constants";
import { SESSION_STATES } from "@/entities/instructor/sessions/assessmentSession.constants";
function validMock(value: NonNullable<ExamGoal["mock"]>) {
  return (
    Number.isInteger(value.count) &&
    value.count > 0 &&
    value.count <= L.ITEMS &&
    Number.isInteger(value.duration) &&
    value.duration > 0 &&
    value.duration <= L.DAY_MINUTES &&
    Boolean(value.seed.trim()) &&
    value.seed.length <= L.TITLE
  );
}
export function applyPrepCommand(models: PrepModels, command: PrepCommand, input: PrepInput): PrepResult {
  const actor = input.actor,
    fail = (error: Extract<PrepOutcome, { ok: false }>["error"], availableCount?: number): PrepResult => ({
      models,
      outcome: { ok: false, error, ...(availableCount === undefined ? {} : { availableCount }) },
    });
  if (!actor.available || actor.guest || !actor.userId || !Number.isFinite(Date.parse(actor.now)))
    return fail(E.ACCESS);
  if (!command.commandId.trim()) return fail(E.REQUIRED);
  const signature = JSON.stringify(command),
    prior = models.learning.prepReceipts.find(
      (r) => r.id === command.commandId && r.ownerId === actor.userId,
    );
  if (prior)
    return prior.signature === signature
      ? {
          models,
          outcome: {
            ok: true,
            goalId: prior.goalId,
            taskId: prior.taskId,
            sessionId: prior.sessionId,
            duplicate: true,
          },
        }
      : fail(E.CONFLICT);
  let learning = models.learning,
    content = models.content,
    outcome: Extract<PrepOutcome, { ok: true }> = { ok: true };
  if (command.kind === A.CLEAR) {
    if (!command.confirmed) return fail(E.REQUIRED);
    const ids = new Set(
      content.assessmentSessions
        .filter(
          (s) =>
            (s.source.kind === "personalPractice" && s.source.ownerId === actor.userId) ||
            (s.source.kind === "studyPack" && s.participants.some((p) => p.userId === actor.userId)),
        )
        .map((s) => s.id),
    );
    const attempts = new Set(
      content.assessmentAttempts
        .filter((a) => a.sessionId && ids.has(a.sessionId) && a.actorId === actor.userId)
        .map((a) => a.id),
    );
    content = {
      ...content,
      assessmentSessions: content.assessmentSessions.filter((s) => !ids.has(s.id)),
      assessmentAttempts: content.assessmentAttempts.filter((a) => !attempts.has(a.id)),
      practiceMilestones: content.practiceMilestones.filter((r) => r.ownerId !== actor.userId),
      packClaims: content.packClaims.filter((r) => r.ownerId !== actor.userId),
    };
    learning = {
      ...learning,
      prepReceipts: learning.prepReceipts.filter((r) => r.ownerId !== actor.userId),
      library: learning.library.map((e) =>
        e.ownerId === actor.userId && e.personal ? { ...e, dueAt: actor.now, revision: e.revision + 1 } : e,
      ),
      mistakeNotes: learning.mistakeNotes.filter((n) => n.ownerId !== actor.userId),
      recallLog: learning.recallLog.filter((r) => r.ownerId !== actor.userId),
      studySessions: learning.studySessions.map((t) =>
        isPrepTask(t) && t.ownerId === actor.userId
          ? {
              ...t,
              revision: t.revision + 1,
              state: S.PENDING,
              completed: [],
              completedAt: null,
              activeSeconds: 0,
              activeSince: null,
              sessionId: null,
            }
          : t,
      ),
      examGoals: learning.examGoals.map((g) =>
        g.ownerId === actor.userId ? { ...g, revision: g.revision + 1, mockSessionIds: [] } : g,
      ),
    };
  } else if (command.kind === A.QUOTAS) {
    if (
      Object.values(command.value).some((n) => !Number.isInteger(n) || n < 0 || n > L.QUOTA) ||
      Object.values(command.value).every((n) => !n)
    )
      return fail(E.REQUIRED);
    learning = { ...learning, prepQuotas: { ...learning.prepQuotas, [actor.userId]: { ...command.value } } };
  } else if (command.kind === A.NOTE) {
    if (
      !actor.personalization ||
      !questionEvidence(prepEvidence(models, actor), command.revisionId).lastWrong
    )
      return fail(E.ACCESS);
    const existing = learning.mistakeNotes.find(
      (n) => n.ownerId === actor.userId && n.revisionId === command.revisionId,
    );
    if ((existing?.revision ?? 0) !== command.expectedRevision) return fail(E.STALE);
    if (
      command.note.length > L.NOTE ||
      command.tags.length > L.TAGS ||
      command.tags.some((t) => t.length > L.TITLE) ||
      (command.state !== "unresolved" && command.state !== "reviewed")
    )
      return fail(E.REQUIRED);
    learning = {
      ...learning,
      mistakeNotes: [
        ...learning.mistakeNotes.filter((n) => n !== existing),
        {
          ownerId: actor.userId,
          revisionId: command.revisionId,
          revision: (existing?.revision ?? 0) + 1,
          note: command.note,
          tags: [...new Set(command.tags.map((t) => t.trim()).filter(Boolean))],
          state: command.state,
        },
      ],
    };
  } else if (command.kind === A.SAVE) {
    const existing = command.goalId
      ? learning.examGoals.find((g) => g.id === command.goalId && g.ownerId === actor.userId && !g.archived)
      : undefined;
    if (command.goalId && !existing) return fail(E.ACCESS);
    if ((existing?.revision ?? 0) !== command.expectedRevision) return fail(E.STALE);
    const d = structuredClone(command.draft);
    try {
      new Intl.DateTimeFormat(undefined, { timeZone: d.timezone }).format(0);
    } catch {
      return fail(E.TIMEZONE);
    }
    const instant = examInstant(d.examLocal, d.timezone);
    if (instant.ambiguous) return fail(E.AMBIGUOUS);
    if (
      !instant.at ||
      Date.parse(instant.at) <= Date.parse(actor.now) ||
      Date.parse(instant.at) - Date.parse(actor.now) > L.DAYS * L.DAY_MS
    )
      return fail(E.DATE);
    if (
      !d.subject.trim() ||
      d.subject.length > L.TITLE ||
      !Number.isInteger(d.dailyMinutes) ||
      d.dailyMinutes < 1 ||
      d.dailyMinutes > L.DAY_MINUTES ||
      !Number.isFinite(d.minutesPerItem) ||
      d.minutesPerItem < 0.25 ||
      d.minutesPerItem > L.DAY_MINUTES ||
      !Number.isInteger(d.reservePercent) ||
      d.reservePercent < 0 ||
      d.reservePercent > 90 ||
      (d.targetPercent !== null &&
        (!Number.isFinite(d.targetPercent) || d.targetPercent < 0 || d.targetPercent > 100)) ||
      (d.mock && !validMock(d.mock))
    )
      return fail(E.REQUIRED);
    if (
      existing &&
      JSON.stringify(existing.source) !== JSON.stringify(d.source) &&
      prepTasks(learning).some((t) => t.goalId === existing.id && t.state !== S.PENDING)
    )
      return fail(E.STATE);
    const items =
      existing && JSON.stringify(existing.source) === JSON.stringify(d.source)
        ? existing.items
        : originItems(content, d.source, actor);
    if (!items?.length || items.length > L.ITEMS) return fail(E.SOURCE);
    const goal: ExamGoal = {
      ...d,
      subject: d.subject.trim(),
      id: existing?.id ?? PREP_IDS.GOAL + content.contentNamespace + ":" + command.commandId,
      ownerId: actor.userId,
      revision: (existing?.revision ?? 0) + 1,
      examAt: instant.at,
      createdAt: existing?.createdAt ?? actor.now,
      archived: false,
      items: structuredClone(items),
      planRevision: (existing?.planRevision ?? 0) + 1,
      unscheduledNew: [],
      unscheduledReview: [],
      mockSessionIds: existing?.mockSessionIds ?? [],
    };
    if (!goalReadable(content, goal, input)) return fail(E.SOURCE);
    content = sealPrepItems(content, items);
    const scheduled = scheduleGoal({ learning, content }, goal, actor);
    learning = {
      ...learning,
      examGoals: [...learning.examGoals.filter((g) => g.id !== goal.id), scheduled.goal],
      studySessions: [
        ...courseStudySessions(learning),
        ...prepTasks(learning).filter((t) => t.goalId !== goal.id),
        ...scheduled.tasks,
      ],
    };
    outcome.goalId = goal.id;
  } else if (
    command.kind === A.REPLAN ||
    command.kind === A.ARCHIVE ||
    command.kind === A.MOCK ||
    command.kind === A.RETRY
  ) {
    const goal = learning.examGoals.find(
      (g) => g.id === command.goalId && g.ownerId === actor.userId && !g.archived,
    );
    if (!goal) return fail(E.ACCESS);
    if (command.kind !== A.RETRY && command.expectedRevision !== goal.revision) return fail(E.STALE);
    if (command.kind === A.ARCHIVE) {
      learning = {
        ...learning,
        examGoals: learning.examGoals.map((g) =>
          g === goal ? { ...g, archived: true, revision: g.revision + 1 } : g,
        ),
      };
      content = {
        ...content,
        assessmentSessions: content.assessmentSessions.map((s) =>
          s.source.kind === "personalPractice" &&
          s.source.goalId === goal.id &&
          s.source.ownerId === actor.userId
            ? { ...s, state: SESSION_STATES.CLOSED, revision: s.revision + 1 }
            : s,
        ),
      };
    } else {
      if (!goalReadable(content, goal, input)) return fail(E.SOURCE);
      if (command.kind === A.REPLAN) {
        if (goal.examAt <= actor.now) return fail(E.DATE);
        const scheduled = scheduleGoal(
          models,
          { ...goal, revision: goal.revision + 1, planRevision: goal.planRevision + 1 },
          actor,
        );
        learning = {
          ...learning,
          examGoals: learning.examGoals.map((g) => (g === goal ? scheduled.goal : g)),
          studySessions: [
            ...courseStudySessions(learning),
            ...prepTasks(learning).filter((t) => t.goalId !== goal.id),
            ...scheduled.tasks,
          ],
        };
      } else if (command.kind === A.MOCK) {
        if (!validMock(command.config)) return fail(E.REQUIRED);
        const selection = mockSelection(content, goal, command.config);
        if (!selection.selected.length || (selection.shortfall && !command.allowSmaller))
          return fail(E.COUNT, selection.selected.length);
        const result = createPrepPractice(
          content,
          goal,
          selection.selected.map((revisionId) => ({ kind: I.QUESTION, revisionId })),
          actor,
          command.commandId,
          P.MOCK,
          command.config.duration,
        );
        if (!result.ok) return fail(result.error);
        content = result.model;
        outcome.sessionId = result.sessionId;
        learning = {
          ...learning,
          examGoals: learning.examGoals.map((g) =>
            g === goal
              ? { ...g, revision: g.revision + 1, mockSessionIds: [...g.mockSessionIds, result.sessionId] }
              : g,
          ),
        };
      } else {
        const ref = goal.items.find((i) => i.kind === I.QUESTION && i.revisionId === command.revisionId);
        if (!ref) return fail(E.SOURCE);
        const info = questionEvidence(prepEvidence(models, actor), command.revisionId);
        if (command.purpose !== P.RETRY && command.purpose !== P.DELAYED && command.purpose !== P.ALTERNATE)
          return fail(E.REQUIRED);
        if (
          command.purpose === P.DELAYED &&
          (!info.lastWrong ||
            Date.parse(actor.now) - Date.parse(info.lastWrong.at) < L.DELAY_HOURS * 60 * L.MINUTE_MS)
        )
          return fail(E.EARLY);
        let revisionId = command.revisionId;
        if (command.purpose === P.ALTERNATE) {
          const family = content.questionFamilies.find(
            (f) =>
              f.ownerId === actor.userId &&
              f.revisionIds.includes(command.revisionId) &&
              f.revisionIds.includes(command.alternativeRevisionId ?? ""),
          );
          if (
            !family ||
            !command.alternativeRevisionId ||
            command.alternativeRevisionId === command.revisionId
          )
            return fail(E.RIGHTS);
          revisionId = command.alternativeRevisionId;
        }
        const result = createPrepPractice(
          content,
          goal,
          [{ kind: I.QUESTION, revisionId }],
          actor,
          command.commandId,
          command.purpose,
          null,
          command.revisionId,
        );
        if (!result.ok) return fail(result.error);
        content = result.model;
        outcome.sessionId = result.sessionId;
        learning = {
          ...learning,
          examGoals: learning.examGoals.map((g) =>
            g === goal ? { ...g, mockSessionIds: [...g.mockSessionIds, result.sessionId] } : g,
          ),
        };
      }
    }
    outcome.goalId = goal.id;
  } else {
    const task = prepTasks(learning).find((t) => t.id === command.taskId && t.ownerId === actor.userId),
      goal = task && learning.examGoals.find((g) => g.id === task.goalId && g.ownerId === actor.userId);
    if (!task || !goal) return fail(E.ACCESS);
    if (task.revision !== command.expectedRevision) return fail(E.STALE);
    if (!goalReadable(content, goal, input)) return fail(E.SOURCE);
    let next: PrepTask = { ...task, revision: task.revision + 1, completed: [...task.completed] };
    const elapsed = task.activeSince
      ? Math.max(0, Math.floor((Date.parse(actor.now) - Date.parse(task.activeSince)) / L.SECOND_MS))
      : 0;
    if (command.kind === A.START) {
      if (task.state === S.DONE || task.state === S.ACTIVE) return fail(E.STATE);
      if (!task.date || task.date > localDate(actor.now, goal.timezone)) return fail(E.EARLY);
      next = { ...next, state: S.ACTIVE, activeSince: actor.now };
      if (!task.sessionId) {
        let refs = task.itemKeys.flatMap((key) => {
          const item = goalItem(goal, key);
          return item ? [item] : [];
        });
        if (task.kind === K.MOCK && goal.mock) {
          const selected = mockSelection(content, goal, goal.mock);
          if (selected.shortfall) return fail(E.COUNT, selected.selected.length);
          refs = selected.selected.map((revisionId) => ({ kind: I.QUESTION, revisionId }));
        }
        if (refs.some((r) => r.kind === I.QUESTION)) {
          const result = createPrepPractice(
            content,
            goal,
            refs,
            actor,
            task.id,
            task.kind === K.MOCK ? P.MOCK : P.TASK,
            task.kind === K.MOCK ? (goal.mock?.duration ?? null) : null,
          );
          if (!result.ok) return fail(result.error);
          content = result.model;
          next.sessionId = result.sessionId;
        }
      }
    } else {
      if (task.state !== S.ACTIVE) return fail(E.STATE);
      if (command.kind === A.CHECK) {
        if (!task.itemKeys.includes(command.itemKey)) return fail(E.SOURCE);
        next.completed = [
          ...task.completed.filter((c) => c.key !== command.itemKey),
          ...(command.checked ? [{ key: command.itemKey, method: "manual" as const }] : []),
        ];
      } else if (command.kind === A.PAUSE)
        next = { ...next, state: S.PAUSED, activeSince: null, activeSeconds: task.activeSeconds + elapsed };
      else {
        const session = content.assessmentSessions.find((s) => s.id === task.sessionId),
          participant = session?.participants.find((p) => p.userId === actor.userId),
          attempt = content.assessmentAttempts.find(
            (a) =>
              a.id === participant?.attemptId &&
              a.actorId === actor.userId &&
              a.state === ATTEMPT_STATES.SUBMITTED &&
              a.receipt,
          );
        if (task.kind === K.MOCK && !attempt) return fail(E.INCOMPLETE);
        for (const answer of attempt?.answers ?? []) {
          const key = packItemKey({ kind: I.QUESTION, revisionId: answer.revisionId });
          if (task.itemKeys.includes(key))
            next.completed = [
              ...next.completed.filter((c) => c.key !== key),
              { key, method: "submitted", attemptId: attempt?.id },
            ];
        }
        if (task.itemKeys.some((key) => !next.completed.some((c) => c.key === key)))
          return fail(E.INCOMPLETE);
        next = {
          ...next,
          state: S.DONE,
          activeSince: null,
          activeSeconds: task.activeSeconds + elapsed,
          completedAt: actor.now,
        };
      }
    }
    learning = { ...learning, studySessions: learning.studySessions.map((t) => (t === task ? next : t)) };
    outcome = { ok: true, goalId: goal.id, taskId: task.id, sessionId: next.sessionId ?? undefined };
  }
  learning = {
    ...learning,
    revision: learning.revision + 1,
    prepReceipts: [
      ...learning.prepReceipts,
      {
        id: command.commandId,
        ownerId: actor.userId,
        signature,
        goalId: outcome.goalId,
        taskId: outcome.taskId,
        sessionId: outcome.sessionId,
      },
    ],
  };
  return { models: { learning, content }, outcome };
}
