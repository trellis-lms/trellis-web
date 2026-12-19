/** Session-local response/rubric samples; authorized submission and grading contracts replace this graph. */
import { INSTRUCTOR_COURSE_IDS } from "../model/instructor.constants";
import { GRADING_AUTHOR, GRADING_MANUAL_ASSESSMENT_ID } from "./grading.constants";
import type { GradingRubric, GradingSubmission } from "./grading.types";
import type { InstructorModel } from "../model/instructor.types";
export function createGradingRubrics(): GradingRubric[] {
  return [
    {
      id: "writing-rubric-v1",
      number: 1,
      questionRevisionId: "rev-5",
      criteria: [
        {
          id: "meaning",
          label: "Communicating the routine",
          description: "Describe a recognizable daily activity in one sentence.",
          max: 2,
        },
        {
          id: "language",
          label: "Language use",
          description: "Use understandable vocabulary and sentence structure.",
          max: 2,
        },
      ],
    },
    {
      id: "writing-rubric-v2",
      number: 2,
      questionRevisionId: "rev-5",
      criteria: [
        {
          id: "meaning",
          label: "Communicating the routine",
          description: "Revised sample guidance, not applied to earlier submissions.",
          max: 1,
        },
        {
          id: "language",
          label: "Language use",
          description: "Expanded sample language guidance under review.",
          max: 3,
        },
      ],
    },
  ];
}
export function createGradingSubmissions(): GradingSubmission[] {
  const chinese = INSTRUCTOR_COURSE_IDS.CHINESE;
  return [
    {
      id: "sub-1",
      revision: 1,
      learnerUserId: "1002",
      learnerName: "Minh Anh",
      cohortId: "cohort-foundations",
      courseSlug: chinese,
      courseVersionId: `${chinese}:v1`,
      assessmentId: GRADING_MANUAL_ASSESSMENT_ID,
      questionRevisionId: "rev-5",
      rubricId: "writing-rubric-v1",
      submittedAt: "2026-12-02T08:00:00Z",
      response: "我每天早上七点去学校。",
      attachments: [{ name: "daily-routine-note.txt", mimeType: "text/plain", sizeBytes: 64 }],
      grades: [],
    },
    {
      id: "sub-2",
      revision: 1,
      learnerUserId: "1004",
      learnerName: "Jamie Park",
      cohortId: "cohort-foundations",
      courseSlug: chinese,
      courseVersionId: `${chinese}:v1`,
      assessmentId: GRADING_MANUAL_ASSESSMENT_ID,
      questionRevisionId: "rev-5",
      rubricId: "writing-rubric-v1",
      submittedAt: "2026-12-01T09:00:00Z",
      response: "我每天早上去图书馆学习中文。",
      attachments: [],
      grades: [
        {
          id: "grade-original-2",
          actor: GRADING_AUTHOR,
          at: "2026-12-02T09:00:00Z",
          rubricId: "writing-rubric-v1",
          scores: { meaning: 2, language: 1 },
          feedback: "The routine is clear. Review word order in a longer response.",
          reason: "Initial review",
        },
      ],
    },
  ];
}
export function linkGradingGraph(model: InstructorModel): InstructorModel {
  const chinese = INSTRUCTOR_COURSE_IDS.CHINESE;
  return {
    ...model,
    courses: model.courses.map((record) => {
      if (record.course.slug !== chinese) return record;
      const assessment = {
        id: GRADING_MANUAL_ASSESSMENT_ID,
        title: "Unit 4 — Language in everyday life",
        lessonId: "practice-greetings",
        questionRevisionIds: ["rev-5"],
        rubricIds: { "rev-5": "writing-rubric-v1" },
        ready: false,
      };
      return {
        ...record,
        versioning: {
          ...record.versioning,
          assessments: [...record.versioning.assessments, assessment],
          history: record.versioning.history.map((version) => ({
            ...version,
            content: {
              ...version.content,
              assessments: [...version.content.assessments, structuredClone(assessment)],
            },
          })),
        },
      };
    }),
  };
}
