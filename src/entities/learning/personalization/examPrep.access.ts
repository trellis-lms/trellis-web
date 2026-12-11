import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { RuntimeActor } from "../assessment/assessmentRuntime.types";
import type { PersonalPracticeSource } from "./examPrep.types";
import { originItems } from "./examPrep.sources";
import { questionShareable } from "../studyPacks/studyPack.sources";
import { resolveQuestionRevision } from "@/entities/instructor/questions/questionAuthoring.selectors";
export function personalPracticeAllowed(
  model: InstructorModel,
  source: PersonalPracticeSource,
  actor: RuntimeActor,
) {
  if (!actor.available || actor.userId !== source.ownerId) return false;
  const refs = originItems(model, source.origin, { ...actor, guest: false, personalization: false });
  if (!refs) return false;
  const owner =
    source.origin.kind === "bank"
      ? actor.userId
      : model.studyPacks.find((p) => source.origin.kind === "pack" && p.id === source.origin.packId)?.ownerId;
  return Boolean(
    owner &&
    source.questionRevisionIds.every(
      (id) =>
        questionShareable(model, id, owner) &&
        (source.origin.kind === "bank"
          ? resolveQuestionRevision(model, id)?.question.bankId === source.origin.bankId
          : refs.some((r) => r.kind === "question" && r.revisionId === id)),
    ),
  );
}
