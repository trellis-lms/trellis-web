import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import { canReadTeachingCohort } from "../groups/teachingGroups.preview";
import {
  INSTRUCTOR_CAPABILITIES as C,
  INSTRUCTOR_ERRORS as E,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_NOW,
  INSTRUCTOR_PERSONAS,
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
import type { ManagedLearner, LearnerCommand, InstructorActivity } from "./learnerManagement.types";
export function canReadManagedLearner(
  model: InstructorModel,
  persona: InstructorPersona,
  row: ManagedLearner,
): boolean {
  const course = model.courses.find((item) => item.course.slug === row.courseSlug);
  const cohort = model.teachingCohorts.find((item) => item.id === row.cohortId);
  return Boolean(
    course &&
    cohort &&
    instructorCan(persona, C.LEARNER_READ) &&
    instructorCanReadCourse(persona, course) &&
    canReadTeachingCohort(persona, cohort) &&
    cohort.scope === course.scope,
  );
}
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
  const row = model.managedLearners.find(
    (item) => item.id === command.target && canReadManagedLearner(model, actor.persona, item),
  );
  const input = command.input;
  const course = model.courses.find((item) => item.course.slug === (input?.courseSlug ?? row?.courseSlug));
  const cohort = model.teachingCohorts.find((item) => item.id === (input?.cohortId ?? row?.cohortId));
  if (
    !course ||
    !cohort ||
    !instructorCanReadCourse(actor.persona, course) ||
    !canReadTeachingCohort(actor.persona, cohort) ||
    course.scope !== cohort.scope
  )
    return { ok: false, error: E.NOT_FOUND };
  if (!instructorCan(actor.persona, C.LEARNER_MANAGE)) return { ok: false, error: E.FORBIDDEN };
  if (!command.confirmed || !command.reason.trim()) return { ok: false, error: M.REASON };
  if (command.kind === A.INVITE) {
    if (!input?.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))
      return { ok: false, error: M.EMAIL };
    if (!course.versioning.history.some((item) => item.id === input.versionId))
      return { ok: false, error: E.NOT_FOUND };
    if (
      model.managedLearners.some(
        (item) =>
          item.courseSlug === course.course.slug &&
          item.email.toLowerCase() === input.email.trim().toLowerCase() &&
          item.state !== S.CANCELLED &&
          item.state !== S.REJECTED,
      )
    )
      return { ok: false, error: M.DUPLICATE };
  } else {
    if (!row) return { ok: false, error: E.NOT_FOUND };
    if (row.revision !== command.expectedRevision) return { ok: false, error: E.CONFLICT };
    const allowed =
      command.kind === A.APPROVE || command.kind === A.REJECT
        ? row.state === S.PENDING
        : command.kind === A.SUSPEND
          ? row.state === S.ACTIVE
          : command.kind === A.RESTORE
            ? row.state === S.SUSPENDED
            : row.state === S.INVITED;
    if (!allowed) return { ok: false, error: M.STATE };
  }
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return { ok: false, error: actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT ? E.CONFLICT : E.FAILURE };
  const state =
    command.kind === A.APPROVE || command.kind === A.RESTORE
      ? S.ACTIVE
      : command.kind === A.REJECT
        ? S.REJECTED
        : command.kind === A.SUSPEND
          ? S.SUSPENDED
          : command.kind === A.CANCEL
            ? S.CANCELLED
            : S.INVITED;
  const created: ManagedLearner | undefined = input
    ? {
        id: `learner-invite-${model.activitySequence}`,
        learnerUserId: `invited-${model.activitySequence}`,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        courseSlug: input.courseSlug,
        cohortId: input.cohortId,
        versionId: input.versionId,
        state: S.INVITED,
        revision: 1,
        progress: 0,
        joinedAt: null,
        lastActiveAt: null,
        invitationAttempts: 1,
        reason: command.reason.trim(),
      }
    : undefined;
  const next = {
    ...model,
    managedLearners:
      command.kind === A.INVITE && created
        ? [...model.managedLearners, created]
        : model.managedLearners.map((item) =>
            item !== row
              ? item
              : {
                  ...item,
                  state,
                  revision: item.revision + 1,
                  joinedAt: state === S.ACTIVE ? (item.joinedAt ?? INSTRUCTOR_NOW) : item.joinedAt,
                  invitationAttempts: item.invitationAttempts + (command.kind === A.RESEND ? 1 : 0),
                  reason: command.reason.trim(),
                },
          ),
    teachingCohorts:
      command.kind === A.APPROVE && row
        ? model.teachingCohorts.map((item) =>
            item !== cohort || item.members.some((member) => member.id === row.learnerUserId)
              ? item
              : {
                  ...item,
                  revision: item.revision + 1,
                  members: [...item.members, { id: row.learnerUserId, name: row.name }],
                },
          )
        : model.teachingCohorts,
  };
  return {
    ok: true,
    model: withActivity(next, {
      courseSlug: course.course.slug,
      action: command.kind,
      actor: actor.persona === INSTRUCTOR_PERSONAS.UNRELATED ? "Lin Wei" : "Noor Ali",
      target: created?.name ?? row?.name ?? course.course.title,
      reason: command.reason.trim(),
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
    actor:
      actorName ??
      (persona === INSTRUCTOR_PERSONAS.UNRELATED
        ? "Lin Wei"
        : persona === INSTRUCTOR_PERSONAS.GRADER
          ? "Delegated reviewer"
          : "Noor Ali"),
    outcome: "success",
  });
}
