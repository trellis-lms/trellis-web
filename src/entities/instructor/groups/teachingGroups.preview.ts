import { COURSE_VERSION_STATES } from "../courses/courseVersion.constants";
import {
  INSTRUCTOR_CAPABILITIES,
  INSTRUCTOR_NOW,
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
  INSTRUCTOR_SCOPES,
} from "../model/instructor.constants";
import { instructorCan, instructorCanReadCourse } from "../model/instructor.preview";
import {
  TEACHING_ACTIONS,
  TEACHING_ERRORS,
  TEACHING_ASSIGNMENT_STATES,
  TEACHING_NOTIFICATION_STATES,
  TEACHING_OFFSET,
  TEACHING_OFFSET_MINUTES,
  MILLISECONDS_PER_MINUTE,
} from "./teachingGroups.constants";
import type { InstructorPersona, InstructorModel, InstructorActor } from "../model/instructor.types";
import type { TeachingCohort, TeachingCommand, TeachingResult } from "./teachingGroups.types";
export function canReadTeachingCohort(persona: InstructorPersona, cohort: TeachingCohort): boolean {
  if ((persona === INSTRUCTOR_PERSONAS.PERSONAL) !== (cohort.scope === INSTRUCTOR_SCOPES.PERSONAL))
    return false;
  return (
    instructorCan(persona, INSTRUCTOR_CAPABILITIES.GROUP_READ) &&
    cohort.grants.some(
      (grant) =>
        grant.persona === persona &&
        grant.active &&
        grant.from <= INSTRUCTOR_NOW &&
        grant.until > INSTRUCTOR_NOW,
    )
  );
}
export function assignmentDueAt(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) return null;
  const instant = Date.parse(`${value.replace(" ", "T")}:00${TEACHING_OFFSET}`);
  if (
    !Number.isFinite(instant) ||
    new Date(instant + TEACHING_OFFSET_MINUTES * MILLISECONDS_PER_MINUTE)
      .toISOString()
      .slice(0, 16)
      .replace("T", " ") !== value
  )
    return null;
  return new Date(instant).toISOString();
}
export function applyTeachingCommand(
  model: InstructorModel,
  command: TeachingCommand,
  actor: InstructorActor,
): TeachingResult {
  const input = command.input;
  const cohort = model.teachingCohorts.find(
    (item) => item.id === input.cohortId && canReadTeachingCohort(actor.persona, item),
  );
  const course = model.courses.find(
    (item) => item.course.slug === input.courseSlug && instructorCanReadCourse(actor.persona, item),
  );
  if (!cohort || !course || cohort.scope !== course.scope)
    return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  if (!instructorCan(actor.persona, INSTRUCTOR_CAPABILITIES.COURSE_ASSIGN))
    return { ok: false, error: INSTRUCTOR_ERRORS.FORBIDDEN };
  if (cohort.revision !== input.expectedMembershipRevision)
    return { ok: false, error: TEACHING_ERRORS.STALE };
  if (
    !course.versioning.history.some(
      (item) => item.id === input.versionId && item.state === COURSE_VERSION_STATES.PUBLISHED,
    )
  )
    return { ok: false, error: TEACHING_ERRORS.VERSION };
  const current = input.assignmentId
    ? model.courseAssignments.find((item) => item.id === input.assignmentId)
    : undefined;
  if (input.assignmentId && (!current || current.cohortId !== cohort.id))
    return { ok: false, error: INSTRUCTOR_ERRORS.NOT_FOUND };
  if (current?.state === TEACHING_ASSIGNMENT_STATES.ASSIGNED)
    return { ok: false, error: TEACHING_ERRORS.LOCKED };
  if (current && current.revision !== input.expectedRevision)
    return { ok: false, error: INSTRUCTOR_ERRORS.CONFLICT };
  const due = assignmentDueAt(input.dueLocal);
  if (!due || due <= INSTRUCTOR_NOW) return { ok: false, error: TEACHING_ERRORS.DUE };
  if (
    new Set(input.exceptions.map((item) => item.memberId)).size !== input.exceptions.length ||
    input.exceptions.some(
      (item) =>
        !cohort.members.some((member) => member.id === item.memberId) ||
        !item.reason.trim() ||
        !assignmentDueAt(item.dueLocal) ||
        (assignmentDueAt(item.dueLocal) ?? "") <= INSTRUCTOR_NOW,
    )
  )
    return { ok: false, error: TEACHING_ERRORS.EXCEPTION };
  const duplicate = model.courseAssignments.find(
    (item) =>
      item.id !== current?.id &&
      item.cohortId === cohort.id &&
      item.courseSlug === course.course.slug &&
      item.versionId === input.versionId,
  );
  if (duplicate) return { ok: false, error: TEACHING_ERRORS.DUPLICATE, existingId: duplicate.id };
  const replay = model.courseAssignments.find((item) => item.id === input.creationKey);
  if (!input.assignmentId && replay) return { ok: true, model, assignmentId: replay.id };
  if (command.kind === TEACHING_ACTIONS.ASSIGN && (!command.confirmed || !input.reason.trim()))
    return { ok: false, error: TEACHING_ERRORS.CONFIRM };
  if (actor.outcome !== INSTRUCTOR_OUTCOMES.SUCCESS)
    return {
      ok: false,
      error:
        actor.outcome === INSTRUCTOR_OUTCOMES.CONFLICT
          ? INSTRUCTOR_ERRORS.CONFLICT
          : INSTRUCTOR_ERRORS.FAILURE,
    };
  const assignment = {
    id: current?.id ?? input.creationKey,
    revision: (current?.revision ?? 0) + 1,
    cohortId: cohort.id,
    courseSlug: course.course.slug,
    versionId: input.versionId,
    dueLocal: input.dueLocal,
    exceptions: structuredClone(input.exceptions),
    reason: input.reason.trim(),
    at: INSTRUCTOR_NOW,
    state:
      command.kind === TEACHING_ACTIONS.SAVE
        ? TEACHING_ASSIGNMENT_STATES.DRAFT
        : TEACHING_ASSIGNMENT_STATES.ASSIGNED,
    notification:
      command.kind === TEACHING_ACTIONS.SAVE
        ? null
        : command.notificationFailed
          ? TEACHING_NOTIFICATION_STATES.FAILED
          : TEACHING_NOTIFICATION_STATES.PENDING,
  };
  return {
    ok: true,
    assignmentId: assignment.id,
    model: {
      ...model,
      assignmentSequence: model.assignmentSequence + (current ? 0 : 1),
      courseAssignments: current
        ? model.courseAssignments.map((item) => (item === current ? assignment : item))
        : [...model.courseAssignments, assignment],
    },
  };
}
