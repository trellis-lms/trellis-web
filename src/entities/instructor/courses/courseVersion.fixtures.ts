import { ASSESSMENT_DRAFT } from "@/entities/learning/studio/studio.fixtures";
/** Version and taxonomy samples, not an official CEFR/HSK mapping or a publishing contract. */
import { COURSE_LANGUAGES } from "@/entities/learning/learning.constants";
import { PUBLISH_STATES } from "@/entities/learning/studio/studio.constants";
import {
  COURSE_VERSION_STATES,
  OUTCOME_FRAMEWORKS,
  VERSION_AUTHOR,
  VERSION_REFERENCE_KINDS,
} from "./courseVersion.constants";
import { INSTRUCTOR_NOW } from "../model/instructor.constants";
import type { InstructorCourse } from "../model/instructor.types";
import type { CourseVersioning, OutcomeDefinition } from "./courseVersion.types";
export const OUTCOME_CATALOG: readonly OutcomeDefinition[] = [
  {
    id: "cefr-reading-time",
    language: COURSE_LANGUAGES.ENGLISH,
    framework: OUTCOME_FRAMEWORKS.CEFR,
    taxonomyVersion: "cefr-sample-2026",
    active: true,
    level: "A1",
    label: "Find an explicit time in a short notice",
  },
  {
    id: "cefr-reading-rules",
    language: COURSE_LANGUAGES.ENGLISH,
    framework: OUTCOME_FRAMEWORKS.CEFR,
    taxonomyVersion: "cefr-sample-2026",
    active: true,
    level: "A1",
    label: "Understand a simple borrowing rule",
  },
  {
    id: "chinese-greeting",
    language: COURSE_LANGUAGES.CHINESE,
    framework: OUTCOME_FRAMEWORKS.CHINESE,
    taxonomyVersion: "chinese-review-1",
    active: true,
    level: "HSK · sample",
    label: "Recognize and respond to a short greeting",
  },
  {
    id: "chinese-tones",
    language: COURSE_LANGUAGES.CHINESE,
    framework: OUTCOME_FRAMEWORKS.CHINESE,
    taxonomyVersion: "chinese-review-1",
    active: true,
    level: "HSK · sample",
    label: "Distinguish tones in a familiar word",
  },
  {
    id: "retired-reading",
    language: COURSE_LANGUAGES.ENGLISH,
    framework: OUTCOME_FRAMEWORKS.CEFR,
    taxonomyVersion: "cefr-sample-2025",
    active: false,
    level: "A1",
    label: "Legacy reading descriptor",
  },
];
export function createCourseVersioning(record: Omit<InstructorCourse, "versioning">): CourseVersioning {
  const first = record.lessons[0];
  const versionId = `${record.course.slug}:v1`;
  const rules = Object.fromEntries(
    record.lessons.map((lesson) => [
      lesson.id,
      {
        prerequisites: [],
        outcomeIds: [
          record.course.language === COURSE_LANGUAGES.ENGLISH ? "cefr-reading-time" : "chinese-greeting",
        ],
      },
    ]),
  );
  const assessments = first
    ? [
        {
          id:
            record.course.language === COURSE_LANGUAGES.CHINESE
              ? ASSESSMENT_DRAFT.id
              : "reading-knowledge-check",
          title:
            record.course.language === COURSE_LANGUAGES.CHINESE
              ? ASSESSMENT_DRAFT.title
              : "Reading and communication check",
          lessonId: first.id,
          questionRevisionIds:
            record.course.language === COURSE_LANGUAGES.CHINESE
              ? [...ASSESSMENT_DRAFT.selectedRevisionIds]
              : ["rev-6"],
          ready: true,
        },
      ]
    : [];
  return {
    draft: {
      id: `${record.course.slug}:v2`,
      number: 2,
      baseVersionId: versionId,
      summary: "Review teaching content and lesson requirements",
    },
    rules,
    assessments,
    history: [
      {
        id: versionId,
        number: 1,
        state: COURSE_VERSION_STATES.PUBLISHED,
        author: VERSION_AUTHOR,
        at: "2026-11-28T09:00:00Z",
        summary: "Initial teaching edition",
        content: structuredClone({
          course: { ...record.course, publishState: PUBLISH_STATES.PUBLISHED },
          lessons: record.lessons,
          rules,
          sourceReference: record.sourceReference,
          assessments,
        }),
      },
    ],
    references: first
      ? [
          {
            id: `${record.course.slug}:enrollment-sample`,
            label: "Sample learner enrollment",
            kind: VERSION_REFERENCE_KINDS.ENROLLMENT,
            versionId,
          },
          {
            id: `${record.course.slug}:attempt-sample`,
            label: "Sample completed knowledge check",
            kind: VERSION_REFERENCE_KINDS.ATTEMPT,
            versionId,
          },
        ]
      : [],
  };
}
export const VERSION_PREVIEW_LEARNER = {
  completedLessonIds: ["pinyin"],
  assessmentScores: {} as Record<string, number>,
  at: INSTRUCTOR_NOW,
};
