import { expect, it } from "vitest";
import { INBOX_KINDS } from "../../inbox/inbox.constants";
import { studentInbox } from "../../inbox/inbox.selectors";
import {
  INSTRUCTOR_ERRORS,
  INSTRUCTOR_OUTCOMES,
  INSTRUCTOR_PERSONAS,
} from "../../model/instructor.constants";
import { createInstructorModel } from "../../model/instructor.fixtures";
import { VIDEO_LESSON_ACTIONS, VIDEO_LESSON_ERRORS } from "../videoLessons.constants";
import { applyVideoLessonCommand } from "../videoLessons.preview";
import { learnerVideoRounds } from "../videoLessons.selectors";

const owner = { id: "teacher-1", name: "Sample Teacher" };

it("refuses giving a class a lesson it still has open, and allows it once the due date passed", () => {
  const model = createInstructorModel("", owner);
  const [given] = model.videoAssignments;
  if (!given) throw new Error("The sample store has no assignment");
  const give = (now: string) =>
    applyVideoLessonCommand(
      model,
      {
        kind: VIDEO_LESSON_ACTIONS.ASSIGN,
        lessonId: given.lessonId,
        cohortIds: given.cohortIds,
        opensAt: now,
        dueAt: "2100-01-01T00:00:00Z",
        steps: given.steps,
      },
      {
        persona: INSTRUCTOR_PERSONAS.PERSONAL,
        outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
        userId: owner.id,
        now,
      },
    );
  expect(give(given.opensAt)).toEqual({ ok: false, error: VIDEO_LESSON_ERRORS.ALREADY_GIVEN });
  expect(give(given.dueAt).ok).toBe(true);
});

it("takes a cancelled assignment from the student and lets the class have the lesson again", () => {
  const model = createInstructorModel("", owner);
  const [given] = model.videoAssignments;
  if (!given) throw new Error("The sample store has no assignment");
  const studentId = model.teachingCohorts.find((cohort) => given.cohortIds.includes(cohort.id))?.members[0]
    ?.id;
  if (!studentId) throw new Error("The assigned class has no student");
  const now = given.opensAt;
  const actor = {
    persona: INSTRUCTOR_PERSONAS.PERSONAL,
    outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
    userId: owner.id,
    now,
  };
  const target = { lessonId: given.lessonId, assignmentId: given.id };

  const cancelled = applyVideoLessonCommand(model, { kind: VIDEO_LESSON_ACTIONS.CANCEL, ...target }, actor);
  if (!cancelled.ok) throw new Error(cancelled.error);

  const rounds = learnerVideoRounds(cancelled.model, studentId, now);
  expect(rounds.map((round) => round.id)).not.toContain(given.id);
  expect(studentInbox(cancelled.model, studentId, rounds, [], now).map((item) => item.kind)).toEqual(
    expect.arrayContaining([INBOX_KINDS.ROUND_OPENED, INBOX_KINDS.ASSIGNMENT_CANCELLED]),
  );
  const again = applyVideoLessonCommand(
    cancelled.model,
    {
      kind: VIDEO_LESSON_ACTIONS.ASSIGN,
      lessonId: given.lessonId,
      cohortIds: given.cohortIds,
      opensAt: now,
      dueAt: "2100-01-01T00:00:00Z",
      steps: given.steps,
    },
    actor,
  );
  expect(again.ok).toBe(true);
  expect(
    applyVideoLessonCommand(
      cancelled.model,
      { kind: VIDEO_LESSON_ACTIONS.CHANGE_DUE, ...target, dueAt: "2100-01-01T00:00:00Z" },
      actor,
    ),
  ).toEqual({ ok: false, error: INSTRUCTOR_ERRORS.CONFLICT });
});

it("changes nothing and reminds nobody once every class of the assignment is archived", () => {
  const model = createInstructorModel("", owner);
  const [given] = model.videoAssignments;
  if (!given) throw new Error("The sample store has no assignment");
  const archived = {
    ...model,
    teachingCohorts: model.teachingCohorts.map((cohort) =>
      given.cohortIds.includes(cohort.id)
        ? { ...cohort, personal: { ...cohort.personal, archived: true } }
        : cohort,
    ),
  };
  const actor = {
    persona: INSTRUCTOR_PERSONAS.PERSONAL,
    outcome: INSTRUCTOR_OUTCOMES.SUCCESS,
    userId: owner.id,
    now: given.opensAt,
  };
  const target = { lessonId: given.lessonId, assignmentId: given.id };

  for (const command of [
    { kind: VIDEO_LESSON_ACTIONS.CANCEL, ...target },
    { kind: VIDEO_LESSON_ACTIONS.REMIND, ...target, studentIds: ["any"], text: "Go" },
  ])
    expect(applyVideoLessonCommand(archived, command, actor)).toEqual({
      ok: false,
      error: INSTRUCTOR_ERRORS.CONFLICT,
    });
});
