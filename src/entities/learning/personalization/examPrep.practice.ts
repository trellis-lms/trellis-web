import { startPersonalPractice } from "../assessment/personalPractice.preview";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { ASSESSMENT_SOURCE_KINDS } from "../assessment/assessmentDefinition.constants";
import { QUESTION_KINDS } from "../studio/studio.constants";
import { PACK_ITEM_KINDS as K } from "../studyPacks/studyPack.constants";
import { PREP_ERRORS as E, PREP_IDS } from "./examPrep.constants";
import type { ExamGoal, PrepActor, PrepItem, PersonalPracticeSource } from "./examPrep.types";
export function createPrepPractice(
  model: InstructorModel,
  goal: ExamGoal,
  refs: PrepItem[],
  actor: PrepActor,
  id: string,
  purpose: PersonalPracticeSource["purpose"],
  duration: number | null,
  referenceRevisionId?: string,
) {
  const questionRevisionIds = refs.filter((i) => i.kind === K.QUESTION).map((i) => i.revisionId);
  if (!questionRevisionIds.length) return { ok: false as const, error: E.SOURCE };
  const sessionId = PREP_IDS.SESSION + id,
    assessmentId = sessionId + ":assessment";
  const result = startPersonalPractice(
    model,
    {
      kind: ASSESSMENT_SOURCE_KINDS.PERSONAL,
      assessmentId,
      ownerId: actor.userId,
      goalId: goal.id,
      origin: structuredClone(goal.source),
      questionRevisionIds,
      purpose,
      referenceRevisionId,
    },
    sessionId,
    goal.subject,
    duration,
    actor,
  );
  return result.ok
    ? { ok: true as const, model: result.model, sessionId }
    : { ok: false as const, error: E.SOURCE };
}
/** Group boundaries are atomic; the seed reorders groups, never creates questions or answer keys. */
export function mockSelection(model: InstructorModel, goal: ExamGoal, config: NonNullable<ExamGoal["mock"]>) {
  const groups = new Map<string, string[]>();
  for (const item of goal.items) {
    if (item.kind !== K.QUESTION) continue;
    const p = resolveQuestionRevision(model, item.revisionId)?.revision.payload;
    if (
      !p ||
      p.kind === QUESTION_KINDS.ESSAY ||
      (config.topics.length && !config.topics.includes(p.topic ?? "")) ||
      (config.groups.length && !config.groups.includes(p.groupId ?? ""))
    )
      continue;
    const key = p.groupId ?? item.revisionId;
    groups.set(key, [...(groups.get(key) ?? []), item.revisionId]);
  }
  function hash(value: string) {
    let n = 2166136261;
    for (const c of value) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
    return n >>> 0;
  }
  const ordered = [...groups].sort(
    (a, b) => hash(config.seed + a[0]) - hash(config.seed + b[0]) || a[0].localeCompare(b[0]),
  );
  const selected: string[] = [];
  for (const [, ids] of ordered) if (selected.length + ids.length <= config.count) selected.push(...ids);
  return {
    selected,
    eligible: [...groups.values()].reduce((n, ids) => n + ids.length, 0),
    shortfall: Math.max(0, config.count - selected.length),
  };
}
