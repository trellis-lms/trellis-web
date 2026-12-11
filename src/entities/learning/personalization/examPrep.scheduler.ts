import { prepTasks } from "./examPrep.tasks";
import { packItemKey } from "../studyPacks/studyPack.sources";
import {
  PREP_TASK_STATES as S,
  PREP_TASK_KINDS as K,
  PREP_IDS,
  PREP_LIMITS as L,
} from "./examPrep.constants";
import { planDates, localDate, examInstant, addDate } from "./examPrep.time";
import { itemDueAt, goalCoverage, prepEvidence } from "./examPrep.evidence";
import type { ExamGoal, PrepActor, PrepModels, PrepTask } from "./examPrep.types";
export function prepCapacity(
  goal: Pick<ExamGoal, "examAt" | "timezone" | "dailyMinutes" | "reservePercent" | "minutesPerItem">,
  now: string,
  count: number,
) {
  const dates = planDates(now, goal.examAt, goal.timezone),
    capacities = dates.map((date) => {
      const end =
        date === localDate(goal.examAt, goal.timezone)
          ? goal.examAt
          : examInstant(addDate(date, 1) + "T00:00", goal.timezone).at;
      return {
        date,
        minutes:
          date === localDate(now, goal.timezone) && end
            ? Math.max(
                0,
                Math.min(goal.dailyMinutes, Math.floor((Date.parse(end) - Date.parse(now)) / L.MINUTE_MS)),
              )
            : goal.dailyMinutes,
      };
    });
  const total = capacities.reduce((n, d) => n + d.minutes, 0),
    reserve = Math.ceil((total * goal.reservePercent) / 100),
    mock = 0;
  const availableNew = total - reserve - mock,
    required = count * goal.minutesPerItem;
  return {
    dates: capacities,
    days: dates.length,
    total,
    reserve,
    availableNew,
    required,
    shortfall: Math.max(0, required - availableNew),
  };
}
/** Deterministic dated extension of the existing plan workspace; completed and interrupted work retains its IDs. */
export function scheduleGoal(models: PrepModels, goal: ExamGoal, actor: PrepActor) {
  const evidence = prepEvidence(models, actor);
  const own = prepTasks(models.learning).filter((t) => t.goalId === goal.id && t.ownerId === actor.userId),
    preserved = own.filter((t) => t.state !== S.PENDING).map((t) => ({ ...t, completed: [...t.completed] }));
  const complete = new Set(preserved.flatMap((t) => t.completed.map((c) => c.key))),
    covered = new Set(preserved.flatMap((t) => (t.kind === K.NEW ? t.itemKeys : [])));
  const unattempted = new Set(
    goalCoverage(models, goal, actor, evidence)
      .items.filter((i) => i.state === "unattempted")
      .map((i) => i.key),
  );
  const pending = goal.items.map(packItemKey).filter((key) => !covered.has(key) && unattempted.has(key)),
    capacity = prepCapacity(goal, actor.now, pending.length),
    today = localDate(actor.now, goal.timezone);
  const free = new Map(capacity.dates.map((d) => [d.date, d.minutes]));
  const tasks: PrepTask[] = [];
  for (const task of preserved) {
    if (task.state === S.DONE) {
      if (task.date && task.date >= today)
        free.set(task.date, Math.max(0, (free.get(task.date) ?? 0) - task.estimatedMinutes));
      tasks.push(task);
      continue;
    }
    const needed = Math.max(
        0,
        task.itemKeys.filter((k) => !task.completed.some((c) => c.key === k)).length * goal.minutesPerItem,
      ),
      day = capacity.dates.find((d) => (free.get(d.date) ?? 0) >= needed)?.date ?? null;
    const elapsed = task.activeSince
      ? Math.max(0, Math.floor((Date.parse(actor.now) - Date.parse(task.activeSince)) / L.SECOND_MS))
      : 0;
    tasks.push({
      ...task,
      state: S.PAUSED,
      date: day,
      revision: task.revision + 1,
      activeSince: null,
      activeSeconds: task.activeSeconds + elapsed,
    });
    if (day) free.set(day, (free.get(day) ?? 0) - needed);
  }
  function task(kind: PrepTask["kind"], date: string | null, keys: string[], minutes: number) {
    const value: PrepTask = {
      id: PREP_IDS.TASK + goal.id + ":" + goal.planRevision + ":" + kind + ":" + (date ?? "unscheduled"),
      goalId: goal.id,
      ownerId: actor.userId,
      revision: 1,
      date,
      kind,
      state: S.PENDING,
      itemKeys: keys,
      completed: [],
      estimatedMinutes: minutes,
      activeSeconds: 0,
      activeSince: null,
      completedAt: null,
      sessionId: null,
    };
    tasks.push(value);
    return value;
  }
  // Reserve a real mock-exam slot before allocating new work; a shortage remains explicitly unscheduled.
  if (goal.mock && !preserved.some((t) => t.kind === K.MOCK)) {
    const day =
      [...capacity.dates].reverse().find((d) => (free.get(d.date) ?? 0) >= (goal.mock?.duration ?? 0))
        ?.date ?? null;
    task(K.MOCK, day, [], goal.mock.duration);
    if (day) free.set(day, (free.get(day) ?? 0) - goal.mock.duration);
  }
  const remainingTotal = [...free.values()].reduce((n, v) => n + v, 0);
  let cumulative = 0,
    allocated = 0;
  const newBudgets = new Map(
    capacity.dates.map((d) => {
      cumulative += free.get(d.date) ?? 0;
      const target = Math.floor((cumulative * (100 - goal.reservePercent)) / 100);
      const budget = target - allocated;
      allocated = target;
      return [d.date, budget];
    }),
  );
  let index = 0;
  for (const { date } of capacity.dates) {
    const count = Math.floor((newBudgets.get(date) ?? 0) / goal.minutesPerItem),
      selected = pending.slice(index, index + count);
    if (selected.length) {
      task(K.NEW, date, selected, selected.length * goal.minutesPerItem);
      index += selected.length;
      free.set(date, (free.get(date) ?? 0) - selected.length * goal.minutesPerItem);
    }
  }
  const due = goal.items
    .map((ref) => ({ key: packItemKey(ref), at: itemDueAt(models, goal, packItemKey(ref), actor, evidence) }))
    .filter((v): v is { key: string; at: string } => Boolean(v.at))
    .filter(
      (v) => !preserved.some((t) => t.kind === K.REVIEW && t.state !== S.DONE && t.itemKeys.includes(v.key)),
    )
    .sort((a, b) => a.at.localeCompare(b.at));
  const waiting = [...due];
  for (const { date } of capacity.dates) {
    const count = Math.floor((free.get(date) ?? 0) / goal.minutesPerItem),
      keys = waiting
        .filter((v) => localDate(v.at, goal.timezone) <= date)
        .slice(0, count)
        .map((v) => v.key);
    if (keys.length) {
      task(K.REVIEW, date, keys, keys.length * goal.minutesPerItem);
      free.set(date, (free.get(date) ?? 0) - keys.length * goal.minutesPerItem);
      for (const key of keys) {
        const i = waiting.findIndex((v) => v.key === key);
        waiting.splice(i, 1);
      }
    }
  }
  const activeUnscheduled = tasks
    .filter((t) => t.date === null && t.kind === K.NEW)
    .flatMap((t) => t.itemKeys.filter((k) => !complete.has(k)));
  return {
    goal: {
      ...goal,
      unscheduledNew: [...pending.slice(index), ...activeUnscheduled],
      unscheduledReview: waiting.map((v) => v.key),
    },
    tasks,
    capacity: { ...capacity, availableNew: Math.floor((remainingTotal * (100 - goal.reservePercent)) / 100) },
  };
}
