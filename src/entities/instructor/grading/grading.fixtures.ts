/** Session-local response/rubric samples; authorized submission and grading contracts replace this graph. */
import { INSTRUCTOR_COURSE_IDS, INSTRUCTOR_PERSONAS, INSTRUCTOR_NOW } from "../model/instructor.constants";
import {
  GRADING_AUTHOR,
  GRADING_DELEGATION_STATES,
  GRADING_MANUAL_ASSESSMENT_ID,
  GRADING_RESEARCH_ASSESSMENT_ID,
  GRADING_RESEARCH_QUESTION_ID,
  GRADING_RESEARCH_REVISION_ID,
  GRADING_ASSIGNMENT_ID,
} from "./grading.constants";
import { QUESTION_KINDS, QUESTION_DIFFICULTIES } from "@/entities/learning/studio/studio.constants";
import { COURSE_LANGUAGES, COURSE_SKILLS } from "@/entities/learning/learning.constants";
import {
  TEACHING_ASSIGNMENT_STATES,
  TEACHING_DEFAULT_DUE,
  TEACHING_NOTIFICATION_STATES,
} from "../groups/teachingGroups.constants";
import type { GradingRubric, GradingSubmission, SubmissionDelegation } from "./grading.types";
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
    {
      id: "meeting-rubric-v1",
      number: 1,
      questionRevisionId: GRADING_RESEARCH_REVISION_ID,
      criteria: [
        { id: "meaning", label: "Main purpose", description: "Explain the purpose of the meeting.", max: 2 },
        { id: "details", label: "Supporting details", description: "Include the agreed next steps.", max: 2 },
        { id: "language", label: "Language use", description: "Use three understandable sentences.", max: 2 },
      ],
    },
  ];
}
export function createGradingSubmissions(): GradingSubmission[] {
  const chinese = INSTRUCTOR_COURSE_IDS.CHINESE;
  const research = INSTRUCTOR_COURSE_IDS.RESEARCH;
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
    {
      id: "sub-3",
      revision: 1,
      learnerUserId: "1007",
      learnerName: "Taylor Reed",
      cohortId: "cohort-lab",
      courseSlug: research,
      courseVersionId: `${research}:v1`,
      assessmentId: GRADING_RESEARCH_ASSESSMENT_ID,
      questionRevisionId: GRADING_RESEARCH_REVISION_ID,
      rubricId: "meeting-rubric-v1",
      submittedAt: "2026-12-01T07:00:00Z",
      response: "我们今天讨论了项目。我们决定先整理资料。下周我们再见面。",
      attachments: [],
      grades: [
        {
          id: "grade-original-3",
          actor: "Lin Wei",
          at: "2026-12-02T07:00:00Z",
          rubricId: "meeting-rubric-v1",
          scores: { meaning: 2, details: 2, language: 1 },
          feedback: "The next steps are clear.",
          reason: "Initial review",
        },
      ],
    },
  ];
}
export function createSubmissionDelegations(): SubmissionDelegation[] {
  return [
    {
      id: "delegation-view",
      persona: INSTRUCTOR_PERSONAS.ASSISTANT,
      submissionIds: ["sub-1"],
      courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
      from: "2026-12-01T00:00:00Z",
      until: "2026-12-15T00:00:00Z",
      state: GRADING_DELEGATION_STATES.ACTIVE,
      canGrade: false,
      canReadKey: false,
    },
    {
      id: "delegation-grade",
      persona: INSTRUCTOR_PERSONAS.GRADER,
      submissionIds: ["sub-1"],
      courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
      from: "2026-12-01T00:00:00Z",
      until: "2026-12-15T00:00:00Z",
      state: GRADING_DELEGATION_STATES.ACTIVE,
      canGrade: true,
      canReadKey: true,
    },
    {
      id: "delegation-expired",
      persona: INSTRUCTOR_PERSONAS.ASSISTANT,
      submissionIds: ["sub-2"],
      courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
      from: "2026-11-01T00:00:00Z",
      until: "2026-12-01T00:00:00Z",
      state: GRADING_DELEGATION_STATES.ACTIVE,
      canGrade: false,
      canReadKey: false,
    },
    {
      id: "delegation-revoked",
      persona: INSTRUCTOR_PERSONAS.GRADER,
      submissionIds: ["sub-3"],
      courseSlug: INSTRUCTOR_COURSE_IDS.RESEARCH,
      from: "2026-11-01T00:00:00Z",
      until: "2026-12-15T00:00:00Z",
      state: GRADING_DELEGATION_STATES.REVOKED,
      canGrade: true,
      canReadKey: true,
    },
  ];
}
export function linkGradingGraph(model: InstructorModel): InstructorModel {
  const researchQuestion = {
    id: GRADING_RESEARCH_QUESTION_ID,
    courseSlug: INSTRUCTOR_COURSE_IDS.RESEARCH,
    revision: 1,
    creationKey: null,
    revisions: [
      {
        id: GRADING_RESEARCH_REVISION_ID,
        number: 1,
        at: INSTRUCTOR_NOW,
        author: "Lin Wei",
        summary: "Meeting-summary response sample",
        sealed: true,
        payload: {
          prompt: "Summarise the meeting in three sentences.",
          kind: QUESTION_KINDS.ESSAY,
          points: 6,
          difficulty: QUESTION_DIFFICULTIES.HARD,
          language: COURSE_LANGUAGES.CHINESE,
          skill: COURSE_SKILLS.WRITING,
          options: [],
          correctOptionId: "",
          acceptedAnswers: [],
          rationale: "Manual review uses the pinned sample rubric.",
        },
      },
    ],
  };
  return {
    ...model,
    questionBank: [...model.questionBank, researchQuestion],
    assignmentSequence: Math.max(model.assignmentSequence, 3),
    courseAssignments: [
      ...model.courseAssignments,
      {
        id: GRADING_ASSIGNMENT_ID,
        revision: 1,
        cohortId: "cohort-lab",
        courseSlug: INSTRUCTOR_COURSE_IDS.RESEARCH,
        versionId: `${INSTRUCTOR_COURSE_IDS.RESEARCH}:v1`,
        dueLocal: TEACHING_DEFAULT_DUE,
        exceptions: [],
        reason: "Research writing schedule",
        state: TEACHING_ASSIGNMENT_STATES.ASSIGNED,
        notification: TEACHING_NOTIFICATION_STATES.PENDING,
        at: INSTRUCTOR_NOW,
      },
    ],
    courses: model.courses.map((record) => {
      if (
        record.course.slug !== INSTRUCTOR_COURSE_IDS.CHINESE &&
        record.course.slug !== INSTRUCTOR_COURSE_IDS.RESEARCH
      )
        return record;
      const chinese = record.course.slug === INSTRUCTOR_COURSE_IDS.CHINESE;
      const assessment = {
        id: chinese ? GRADING_MANUAL_ASSESSMENT_ID : GRADING_RESEARCH_ASSESSMENT_ID,
        title: chinese ? "Unit 4 — Language in everyday life" : "Unit 3 — Meetings",
        lessonId: chinese ? "practice-greetings" : "",
        questionRevisionIds: [chinese ? "rev-5" : GRADING_RESEARCH_REVISION_ID],
        rubricIds: {
          [chinese ? "rev-5" : GRADING_RESEARCH_REVISION_ID]: chinese
            ? "writing-rubric-v1"
            : "meeting-rubric-v1",
        },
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
