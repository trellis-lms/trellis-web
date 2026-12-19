import { instructorCan } from "../model/instructor.preview";
import { findClassStudent } from "./learnerManagement.selectors";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_NOW,
} from "../model/instructor.constants";
import {
  LEARNER_ACTIONS as A,
  LEARNER_STATES as S,
  MANAGEMENT_ERRORS as M,
  ACTIVITY_KINDS as K,
} from "./learnerManagement.constants";
import type {
  InstructorModel,
  InstructorPersona,
  InstructorActor,
  InstructorResult,
} from "../model/instructor.types";
import type { LearnerCommand, InstructorActivity } from "./learnerManagement.types";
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
export function applyLearnerCommand(
  model: InstructorModel,
  command: LearnerCommand,
  actor: InstructorActor,
): InstructorResult {
  const student = findClassStudent(model, actor.persona, command.target);
  if (!student) return { ok: false, error: E.NOT_FOUND };
  if (!instructorCan(actor.persona, C.LEARNER_MANAGE)) return { ok: false, error: E.FORBIDDEN };
  if (!command.confirmed || !command.reason.trim()) return { ok: false, error: M.REASON };
  if (student.state !== (command.kind === A.SUSPEND ? S.ACTIVE : S.SUSPENDED))
    return { ok: false, error: M.STATE };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return { ok: false, error: actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT ? E.CONFLICT : E.FAILURE };
  const reason = command.reason.trim();
  const state = command.kind === A.SUSPEND ? S.SUSPENDED : S.ACTIVE;
  const next: InstructorModel = {
    ...model,
    suspendedLearners:
      state === S.SUSPENDED
        ? [...model.suspendedLearners, { id: student.id, reason }]
        : model.suspendedLearners.filter((item) => item.id !== student.id),
    // Course-source rounds (retired in P2) still read this roster for eligibility.
    managedLearners: model.managedLearners.map((item) =>
      item.learnerUserId === student.id ? { ...item, state, revision: item.revision + 1, reason } : item,
    ),
  };
  return {
    ok: true,
    model: withActivity(next, {
      action: command.kind,
      actor: "Noor Ali",
      target: student.name,
      reason,
      outcome: "success",
    }),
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
    courseSlug = "",
    reason = "";
  const grade = after.gradingSubmissions.find(
    (item) => item.revision !== before.gradingSubmissions.find((old) => old.id === item.id)?.revision,
  );
  const question = after.questionBank.find(
    (item) => item.revision !== before.questionBank.find((old) => old.id === item.id)?.revision,
  );
  const course = after.courses.find(
    (item) => item.revision !== before.courses.find((old) => old.course.slug === item.course.slug)?.revision,
  );
  const assignment = after.courseAssignments.find(
    (item) => item.revision !== before.courseAssignments.find((old) => old.id === item.id)?.revision,
  );
  if (grade) {
    action = K.GRADE;
    target = grade.learnerName;
    courseSlug = grade.courseSlug ?? "";
    reason = grade.grades.at(-1)?.reason ?? "";
  } else if (question) {
    action = K.QUESTION;
    target = question.revisions.at(-1)?.payload.prompt ?? question.id;
    courseSlug = question.courseSlug ?? "";
    reason = question.revisions.at(-1)?.summary ?? "";
  } else if (course) {
    action = K.COURSE;
    target = course.course.title;
    courseSlug = course.course.slug;
    reason = course.versioning.draft?.summary ?? "";
  } else if (assignment) {
    action = K.ASSIGNMENT;
    courseSlug = assignment.courseSlug;
    target = after.teachingCohorts.find((item) => item.id === assignment.cohortId)?.name ?? "";
    reason = assignment.reason;
  }
  if (!action) return after;
  return withActivity(after, {
    action,
    target,
    courseSlug,
    reason,
    actor: actorName ?? "Noor Ali",
    outcome: "success",
  });
}
