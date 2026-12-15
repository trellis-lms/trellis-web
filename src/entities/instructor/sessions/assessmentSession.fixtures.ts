import { INSTRUCTOR_COURSE_IDS } from "../model/instructor.constants";
import { GRADING_MANUAL_ASSESSMENT_ID } from "../grading/grading.constants";
import { SESSION_STATES as S } from "./assessmentSession.constants";
import { defaultSessionSettings } from "./assessmentSession.defaults";
import type { InstructorModel } from "../model/instructor.types";
import type { ReviewAttempt } from "../assessmentReview/assessmentReview.types";
/** Each delivered sample attempt owns one session, learner, frozen assessment and rubric submission. */
export function addSessionSamples(model: InstructorModel): InstructorModel {
  const courseSlug = INSTRUCTOR_COURSE_IDS.CHINESE,
    versionId = `${courseSlug}:v1`;
  const attempt: ReviewAttempt = {
    id: "session-writing-attempt-1",
    courseSlug,
    versionId,
    assessmentId: GRADING_MANUAL_ASSESSMENT_ID,
    cohortId: "cohort-foundations",
    learnerUserId: "1002",
    learnerName: "Minh Anh",
    submittedAt: "2026-12-02T08:00:00Z",
    answers: [
      {
        revisionId: "rev-5",
        selectedOptionIds: [],
        text: "我每天早上七点去学校。",
        points: null,
        manualSubmissionId: "sub-1",
      },
    ],
  };
  const participants = model.managedLearners
    .filter((l) => l.courseSlug === courseSlug && l.state === "active" && l.versionId === versionId)
    .map((l) => ({
      learnerId: l.id,
      userId: l.learnerUserId,
      name: l.name,
      cohortId: l.cohortId,
      attemptIds: l.learnerUserId === "1002" ? [attempt.id] : [],
      restricted: false,
      invalidated: false,
      started: l.learnerUserId === "1002",
      attemptId: l.learnerUserId === "1002" ? attempt.id : null,
      alias: "",
      aliasHistory: [],
    }));
  return {
    ...model,
    sessionSequence: 2,
    assessmentAttempts: [...model.assessmentAttempts, attempt],
    assessmentSessions: [
      {
        id: "session-1",
        source: { kind: "course", courseSlug, versionId, assessmentId: GRADING_MANUAL_ASSESSMENT_ID },
        courseSlug,
        versionId,
        assessmentId: GRADING_MANUAL_ASSESSMENT_ID,
        revision: 1,
        policyRevision: 1,
        state: S.OPEN,
        settings: defaultSessionSettings("Winter writing check"),
        participants,
        releases: [],
        receipts: [],
      },
    ],
  };
}
