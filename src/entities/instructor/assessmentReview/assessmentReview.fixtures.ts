/** Instructor-only frozen answer samples; authorized attempt contracts replace this fixture. */
import { ASSESSMENT_REVIEW_ID, ASSESSMENT_SETTINGS_DEFAULT } from "./assessmentReview.constants";
import { INSTRUCTOR_COURSE_IDS, INSTRUCTOR_NOW } from "../model/instructor.constants";
import { QUESTION_KINDS as Q, QUESTION_DIFFICULTIES } from "@/entities/learning/studio/studio.constants";
import { COURSE_LANGUAGES, COURSE_SKILLS } from "@/entities/learning/learning.constants";
import type { InstructorModel } from "../model/instructor.types";
import type { AuthoredQuestion } from "../questions/questionAuthoring.types";
export function addAssessmentSamples(model: InstructorModel): InstructorModel {
  const samples: AuthoredQuestion[] = [
    {
      id: "q-five-multiple",
      courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
      revision: 1,
      creationKey: null,
      revisions: [
        {
          id: "five-multiple:r1",
          number: 1,
          sealed: true,
          at: INSTRUCTOR_NOW,
          author: "Noor Ali",
          summary: "Multiple-answer sample",
          payload: {
            kind: Q.MULTI_CHOICE,
            prompt: "Select the two greetings.",
            points: 3,
            difficulty: QUESTION_DIFFICULTIES.EASY,
            language: COURSE_LANGUAGES.CHINESE,
            skill: COURSE_SKILLS.READING,
            options: [
              { id: "hello", text: "你好" },
              { id: "morning", text: "早上好" },
              { id: "book", text: "书" },
            ],
            correctOptionId: "",
            correctOptionIds: ["hello", "morning"],
            acceptedAnswers: [],
            rationale: "Both greeting expressions are required in this all-or-nothing sample.",
          },
        },
      ],
    },
    {
      id: "q-five-boolean",
      courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
      revision: 1,
      creationKey: null,
      revisions: [
        {
          id: "five-boolean:r1",
          number: 1,
          sealed: true,
          at: INSTRUCTOR_NOW,
          author: "Noor Ali",
          summary: "True/false sample",
          payload: {
            kind: Q.TRUE_FALSE,
            prompt: "图书馆 means library.",
            points: 2,
            difficulty: QUESTION_DIFFICULTIES.EASY,
            language: COURSE_LANGUAGES.CHINESE,
            skill: COURSE_SKILLS.READING,
            options: [
              { id: "true", text: "True" },
              { id: "false", text: "False" },
            ],
            correctOptionId: "true",
            acceptedAnswers: [],
            rationale: "图书馆 is a library.",
          },
        },
      ],
    },
    {
      id: "q-five-short",
      courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
      revision: 1,
      creationKey: null,
      revisions: [
        {
          id: "five-short:r1",
          number: 1,
          sealed: true,
          at: INSTRUCTOR_NOW,
          author: "Noor Ali",
          summary: "Exact-answer sample",
          payload: {
            kind: Q.SHORT_ANSWER,
            prompt: "Type the Chinese word for a book.",
            points: 2,
            difficulty: QUESTION_DIFFICULTIES.EASY,
            language: COURSE_LANGUAGES.CHINESE,
            skill: COURSE_SKILLS.WRITING,
            options: [],
            correctOptionId: "",
            acceptedAnswers: ["书"],
            rationale: "This example compares the listed answer exactly after trimming whitespace.",
          },
        },
      ],
    },
  ];
  const ids = ["rev-2", "five-multiple:r1", "five-boolean:r1", "five-short:r1", "rev-5"];
  const assessment = {
    id: ASSESSMENT_REVIEW_ID,
    title: "Everyday Chinese — Five ways to respond",
    lessonId: "practice-greetings",
    questionRevisionIds: ids,
    ready: false,
    settings: ASSESSMENT_SETTINGS_DEFAULT,
  };
  return {
    ...model,
    questionBank: [...model.questionBank, ...samples],
    courses: model.courses.map((course) =>
      course.course.slug !== INSTRUCTOR_COURSE_IDS.CHINESE
        ? course
        : {
            ...course,
            versioning: {
              ...course.versioning,
              assessments: [...course.versioning.assessments, assessment],
              history: course.versioning.history.map((version) => ({
                ...version,
                content: {
                  ...version.content,
                  assessments: [...version.content.assessments, structuredClone(assessment)],
                },
              })),
            },
          },
    ),
    assessmentAttempts: [
      {
        id: "attempt-mixed-1",
        courseSlug: INSTRUCTOR_COURSE_IDS.CHINESE,
        cohortId: "cohort-foundations",
        versionId: `${INSTRUCTOR_COURSE_IDS.CHINESE}:v1`,
        learnerUserId: "1002",
        learnerName: "Minh Anh",
        assessmentId: ASSESSMENT_REVIEW_ID,
        submittedAt: "2026-12-02T08:00:00Z",
        answers: [
          {
            revisionId: ids[0] ?? "",
            selectedOptionIds: ["option-1"],
            text: "",
            points: 2,
            manualSubmissionId: null,
          },
          {
            revisionId: ids[1] ?? "",
            selectedOptionIds: ["hello"],
            text: "",
            points: 0,
            manualSubmissionId: null,
          },
          {
            revisionId: ids[2] ?? "",
            selectedOptionIds: ["true"],
            text: "",
            points: 2,
            manualSubmissionId: null,
          },
          {
            revisionId: ids[3] ?? "",
            selectedOptionIds: [],
            text: "书",
            points: 2,
            manualSubmissionId: null,
          },
          {
            revisionId: ids[4] ?? "",
            selectedOptionIds: [],
            text: "我每天早上七点去学校。",
            points: null,
            manualSubmissionId: "sub-1",
          },
        ],
      },
    ],
  };
}
