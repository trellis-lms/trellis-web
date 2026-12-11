import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
import { INSTRUCTOR_SCOPES } from "@/entities/instructor/model/instructor.constants";
import { PACK_ITEM_KINDS as K } from "../studyPacks/studyPack.constants";
import { packItemKey, questionShareable, resolvePackItem } from "../studyPacks/studyPack.sources";
import { resolvePackAccess } from "../studyPacks/studyPack.selectors";
import type { ExamGoal, PrepActor, PrepItem, PrepSource, PrepInput } from "./examPrep.types";
export function originItems(model: InstructorModel, source: PrepSource, actor: PrepActor): PrepItem[] | null {
  if (!actor.available || actor.guest) return null;
  if (source.kind === "bank") {
    const bank = model.questionBanks.find(
      (b) => b.id === source.bankId && b.ownerId === actor.userId && b.scope === INSTRUCTOR_SCOPES.PERSONAL,
    );
    if (!bank) return null;
    return model.questionBank
      .filter((q) => q.bankId === bank.id)
      .flatMap((q) => {
        const revision = q.revisions.at(-1);
        return revision && questionShareable(model, revision.id, bank.ownerId)
          ? [{ kind: K.QUESTION, revisionId: revision.id }]
          : [];
      });
  }
  const share = source.shareId
    ? model.packShares.find((s) => s.id === source.shareId && !s.revoked)
    : undefined;
  if (source.shareId && !share) return null;
  const access = resolvePackAccess(model, actor, source.packId, source.revisionId, share?.token);
  return access
    ? access.revision.items.filter((i): i is PrepItem => i.kind !== K.WORKBOOK).map((i) => ({ ...i }))
    : null;
}
export function goalReadable(model: InstructorModel, goal: ExamGoal, input: PrepInput) {
  const refs = originItems(model, goal.source, input.actor);
  if (!refs || goal.ownerId !== input.actor.userId || goal.archived) return false;
  return goal.items.every((item) => {
    if (!resolvePackItem(model, item, input.sources)) return false;
    if (item.kind !== K.QUESTION) return true;
    const owner =
      goal.source.kind === "bank"
        ? input.actor.userId
        : model.studyPacks.find((p) => goal.source.kind === "pack" && p.id === goal.source.packId)?.ownerId;
    return Boolean(
      owner &&
      questionShareable(model, item.revisionId, owner) &&
      (goal.source.kind === "bank"
        ? resolveQuestionRevision(model, item.revisionId)?.question.bankId === goal.source.bankId
        : refs.some((r) => r.kind === K.QUESTION && r.revisionId === item.revisionId)),
    );
  });
}
export function sealPrepItems(model: InstructorModel, items: PrepItem[]): InstructorModel {
  const refs = new Set(items.filter((i) => i.kind === K.QUESTION).map((i) => i.revisionId));
  return {
    ...model,
    questionBank: model.questionBank.map((q) =>
      q.revisions.some((r) => refs.has(r.id))
        ? { ...q, revisions: q.revisions.map((r) => (refs.has(r.id) ? { ...r, sealed: true } : r)) }
        : q,
    ),
  };
}
export function goalItem(goal: ExamGoal, key: string) {
  return goal.items.find((i) => packItemKey(i) === key);
}
