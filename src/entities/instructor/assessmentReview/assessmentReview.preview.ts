import { latestSubmitted } from "@/entities/learning/revisions/revision.selectors";
import { instructorCan } from "../model/instructor.preview";
import { INSTRUCTOR_CAPABILITIES as C } from "../model/instructor.constants";
import { gradeTotal } from "../grading/grading.preview";
import type { InstructorModel, InstructorPersona } from "../model/instructor.types";
import type { ReviewAttempt } from "./assessmentReview.types";
/** A hand-in is the teacher's to read when it belongs to one of their rounds and carries a paper to grade. */
export function canReadReviewAttempt(
  model: InstructorModel,
  persona: InstructorPersona,
  attempt: ReviewAttempt,
): boolean {
  return (
    instructorCan(persona, C.QUESTION_READ) &&
    model.assessmentSessions.some((session) => session.id === attempt.sessionId) &&
    attempt.answers.some((answer) =>
      Boolean(
        answer.manualSubmissionId &&
        model.gradingSubmissions.some(
          (sub) =>
            sub.id === answer.manualSubmissionId &&
            sub.learnerUserId === attempt.learnerUserId &&
            sub.sessionId === attempt.sessionId,
        ),
      ),
    )
  );
}
export function attemptScore(model: InstructorModel, attempt: ReviewAttempt) {
  const values = attempt.answers.map((answer) => {
    if (!answer.manualSubmissionId) return answer.points;
    const sub = latestSubmitted(model, answer.manualSubmissionId);
    const latest = sub?.grades.at(-1);
    return latest ? gradeTotal(latest) : null;
  });
  return {
    pending: values.filter((value) => value === null).length,
    score: values.reduce<number>((sum, value) => sum + (value ?? 0), 0),
  };
}
