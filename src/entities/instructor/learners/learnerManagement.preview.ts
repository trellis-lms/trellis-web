import { INSTRUCTOR_NOW } from "../model/instructor.constants";
import { ACTIVITY_KINDS as K } from "./learnerManagement.constants";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import type { InstructorActivity } from "./learnerManagement.types";
export function withActivity(
  model: InstructorModel,
  entry: Omit<InstructorActivity, "id" | "at"> & { at?: string },
): InstructorModel {
  return {
    ...model,
    activitySequence: model.activitySequence + 1,
    activity: [
      { ...entry, id: `activity-${model.activitySequence}`, at: entry.at ?? INSTRUCTOR_NOW },
      ...model.activity,
    ],
  };
}
export function recordModelActivity(
  before: InstructorModel,
  after: InstructorModel,
  persona: InstructorPersona,
  actorName?: string,
): InstructorModel {
  if (before.activity !== after.activity) return after;
  let action: InstructorActivity["action"] | undefined,
    target = "",
    reason = "";
  const grade = after.gradingSubmissions.find(
    (item) => item.revision !== before.gradingSubmissions.find((old) => old.id === item.id)?.revision,
  );
  const question = after.questionBank.find(
    (item) => item.revision !== before.questionBank.find((old) => old.id === item.id)?.revision,
  );
  if (grade) {
    action = K.GRADE;
    target = grade.learnerName;
    reason = grade.grades.at(-1)?.reason ?? "";
  } else if (question) {
    action = K.QUESTION;
    target = question.revisions.at(-1)?.payload.prompt ?? question.id;
    reason = question.revisions.at(-1)?.summary ?? "";
  }
  if (!action) return after;
  return withActivity(after, {
    action,
    target,
    reason,
    actor: actorName ?? "",
    outcome: "success",
  });
}
