import { expect, it } from "vitest";
import { INSTRUCTOR_OUTCOMES, INSTRUCTOR_PERSONAS } from "../../model/instructor.constants";
import { createInstructorModel } from "../../model/instructor.fixtures";
import { VIDEO_LESSON_ACTIONS, VIDEO_LESSON_ERRORS } from "../videoLessons.constants";
import { applyVideoLessonCommand } from "../videoLessons.preview";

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
