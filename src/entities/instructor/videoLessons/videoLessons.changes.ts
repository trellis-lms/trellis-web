import { INSTRUCTOR_ERRORS as E } from "../model/instructor.constants";
import type { InstructorModel, InstructorResult } from "../model/instructor.types";
import { VIDEO_LESSON_ACTIONS as A, VIDEO_LESSON_ERRORS } from "./videoLessons.constants";
import type { VideoAssignment, VideoLesson, VideoLessonCommand } from "./videoLessons.types";

type Change = Extract<VideoLessonCommand, { kind: typeof A.CHANGE_DUE | typeof A.CANCEL }>;

/** Such an assignment is history: nothing about it changes and nobody is reminded of it. */
export function isOfArchivedClassesOnly(model: InstructorModel, assignment: VideoAssignment): boolean {
  return model.teachingCohorts
    .filter((cohort) => assignment.cohortIds.includes(cohort.id))
    .every((cohort) => cohort.personal?.archived);
}

/** Moves the due date of an assignment or takes it away, as long as one of its classes is still active. */
export function changeAssignment(
  model: InstructorModel,
  lesson: VideoLesson,
  command: Change,
  now: string,
): InstructorResult {
  const assignment = model.videoAssignments.find(
    (item) => item.id === command.assignmentId && item.lessonId === lesson.id,
  );
  if (!assignment) return { ok: false, error: E.NOT_FOUND };
  if (assignment.cancelledAt || isOfArchivedClassesOnly(model, assignment))
    return { ok: false, error: E.CONFLICT };
  const replace = (next: VideoAssignment): InstructorResult => ({
    ok: true,
    model: {
      ...model,
      videoAssignments: model.videoAssignments.map((item) => (item.id === next.id ? next : item)),
    },
  });
  if (command.kind === A.CANCEL) return replace({ ...assignment, cancelledAt: now });

  const due = Date.parse(command.dueAt);
  if (!(due > Date.parse(assignment.opensAt) && due > Date.parse(now)))
    return { ok: false, error: E.DURATION };
  if (due === Date.parse(assignment.dueAt)) return { ok: true, model };
  // A class has one live assignment of a lesson; a new date must not give it a second one.
  const isSecond = model.videoAssignments.some(
    (other) =>
      other.id !== assignment.id &&
      other.lessonId === lesson.id &&
      !other.cancelledAt &&
      Date.parse(other.dueAt) > Date.parse(now) &&
      other.cohortIds.some((id) => assignment.cohortIds.includes(id)),
  );
  if (isSecond) return { ok: false, error: VIDEO_LESSON_ERRORS.ALREADY_GIVEN };
  return replace({ ...assignment, dueAt: command.dueAt, dueChangedAt: now });
}
