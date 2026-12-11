import { addPublicStudyPack, emptyPackModel } from "@/entities/learning/studyPacks/studyPack.fixtures";
import { addSessionSamples } from "../sessions/assessmentSession.fixtures";
import { createLearningDocuments } from "../materials/material.fixtures";
import { addAssessmentSamples } from "../assessmentReview/assessmentReview.fixtures";
import { createManagedLearners, INITIAL_ACTIVITY } from "../learners/learnerManagement.fixtures";
import {
  createGradingRubrics,
  createGradingSubmissions,
  createSubmissionDelegations,
  linkGradingGraph,
} from "../grading/grading.fixtures";
import { createTeachingCohorts, createCourseAssignments } from "../groups/teachingGroups.fixtures";
import { createAuthoredQuestions } from "../questions/questionAuthoring.fixtures";
/** Session-only Studio fixtures; authorized authoring contracts replace this model when integrated. */
import { STUDIO_COURSE, STUDIO_COURSES } from "@/entities/learning/studio/studio.fixtures";
import { LESSON_KINDS, COURSE_LANGUAGES, COURSE_ART } from "@/entities/learning/learning.constants";
import { PUBLISH_STATES, LESSON_VISIBILITIES } from "@/entities/learning/studio/studio.constants";
import type { StudioCourseRow, StudioLessonDraft } from "@/entities/learning/studio/studio.types";
import { INSTRUCTOR_SCOPES, INSTRUCTOR_NOW } from "./instructor.constants";
import { createCourseVersioning } from "../courses/courseVersion.fixtures";
import type { InstructorCourse, InstructorModel } from "./instructor.types";

export function createInstructorModel(contentNamespace = ""): InstructorModel {
  const rowFor = (slug: string): StudioCourseRow => {
    const row = STUDIO_COURSES.find((item) => item.slug === slug);
    if (!row) {
      throw new Error("Missing linked Studio course fixture");
    }
    return { ...row };
  };
  const chineseLessons: StudioLessonDraft[] = [
    { ...STUDIO_COURSE.openLesson },
    {
      id: "greetings",
      number: "1.2",
      title: "Basic Greetings",
      kind: LESSON_KINDS.READING,
      durationMinutes: 15,
      description: "Read short greetings and choose an appropriate response.",
      objectives: ["Recognize a greeting.", "Respond politely to a classmate."],
      mediaFileName: "",
      mediaSizeBytes: 0,
      mediaDurationSeconds: 0,
      visibility: LESSON_VISIBILITIES.VISIBLE,
      tags: ["Greetings", "Reading"],
    },
    {
      id: "practice-greetings",
      number: "1.3",
      title: "Practice: Greetings",
      kind: LESSON_KINDS.PRACTICE,
      durationMinutes: 10,
      description: "Practice introducing yourself in a short classroom dialogue.",
      objectives: ["Introduce yourself using a short greeting."],
      mediaFileName: "",
      mediaSizeBytes: 0,
      mediaDurationSeconds: 0,
      visibility: LESSON_VISIBILITIES.HIDDEN,
      tags: ["Speaking", "Practice"],
    },
  ];
  const reading: StudioLessonDraft = {
    id: "library-notice",
    number: "1.1",
    title: "Reading a library notice",
    kind: LESSON_KINDS.READING,
    durationMinutes: 15,
    description: "Find opening hours and borrowing rules in a short library notice.",
    objectives: ["Find a stated time in a short English text."],
    mediaFileName: "",
    mediaSizeBytes: 0,
    mediaDurationSeconds: 0,
    visibility: LESSON_VISIBILITIES.VISIBLE,
    tags: ["Reading", "English A1"],
  };
  const records: Omit<InstructorCourse, "versioning">[] = [
    {
      scope: INSTRUCTOR_SCOPES.ACADEMY,
      sourceReference: null,
      revision: 1,
      lessonRevisions: {},
      course: {
        ...STUDIO_COURSE,
        modules: STUDIO_COURSE.modules.map((module) => ({
          ...module,
          lessons: module.lessons.map((item) => ({ ...item })),
        })),
      },
      row: rowFor(STUDIO_COURSE.slug),
      lessons: chineseLessons,
    },
    {
      scope: INSTRUCTOR_SCOPES.ACADEMY,
      sourceReference: { datasetId: "dataset-language", version: 8 },
      revision: 1,
      lessonRevisions: {},
      course: {
        slug: "english-everyday-communication",
        title: "English for Everyday Communication",
        art: COURSE_ART.LANDMARK,
        language: COURSE_LANGUAGES.ENGLISH,
        publishState: PUBLISH_STATES.DRAFT,
        savedMinutesAgo: 0,
        openLesson: reading,
        modules: [
          {
            id: "reading-notices",
            number: 1,
            title: "Everyday reading",
            durationMinutes: 15,
            lessons: [reading],
          },
        ],
      },
      row: { ...rowFor("english-everyday-communication"), updatedAt: INSTRUCTOR_NOW },
      lessons: [reading],
    },
    {
      scope: INSTRUCTOR_SCOPES.RESEARCH,
      sourceReference: null,
      revision: 1,
      lessonRevisions: {},
      course: {
        ...STUDIO_COURSE,
        slug: "business-chinese",
        title: "Business Chinese",
        art: COURSE_ART.SKYLINE,
        modules: [],
        openLesson: STUDIO_COURSE.openLesson,
      },
      row: rowFor("business-chinese"),
      lessons: [],
    },
  ];
  const model = linkGradingGraph({
    studyPacks: [],
    packShares: [],
    savedPacks: [],
    packClaims: [],
    contentImports: [],
    standaloneAssessments: [],
    standaloneSequence: 1,
    questionBanks: [],
    groupSequence: 1,
    assessmentSessions: [],
    sessionSequence: 1,
    importedPackages: [],
    revokedAuthoringAssets: [],
    toolLinks: [],
    learningDocuments: createLearningDocuments(),
    withdrawals: [],
    assessmentAttempts: [],
    managedLearners: [],
    activity: [INITIAL_ACTIVITY],
    activitySequence: 2,
    gradingSubmissions: createGradingSubmissions(),
    gradingRubrics: createGradingRubrics(),
    submissionDelegations: createSubmissionDelegations(),
    gradeSequence: 1,
    questionBank: createAuthoredQuestions(),
    practiceGamePreferences: {},
    practiceMilestones: [],
    feedbackTemplates: [],
    workbooks: [],
    questionFamilies: [],
    contentNamespace,
    questionSequence: 1,
    teachingCohorts: createTeachingCohorts(),
    courseAssignments: createCourseAssignments(),
    assignmentSequence: 2,
    courses: records.map((record) => ({
      ...record,
      versioning: createCourseVersioning(record),
      row: {
        ...record.row,
        versionCount: 1,
        publishState: PUBLISH_STATES.DRAFT,
        learnerCount: record.lessons.length ? 1 : 0,
        updatedAt: INSTRUCTOR_NOW,
      },
      lessonRevisions: Object.fromEntries(record.lessons.map((lesson) => [lesson.id, 1])),
    })),
  });
  const sampled = addSessionSamples(
    addAssessmentSamples({ ...model, managedLearners: createManagedLearners(model) }),
  );
  return addPublicStudyPack({
    ...sampled,
    questionBanks: sampled.courses.map((record) => ({
      id: `course-bank-${record.course.slug}`,
      ownerId: record.scope === INSTRUCTOR_SCOPES.RESEARCH ? "1003" : "1006",
      scope: record.scope,
      name: record.course.title,
      subject: record.course.subject ?? record.course.language ?? record.course.title,
      revision: 1,
      archived: false,
      writerIds: [],
    })),
    questionBank: sampled.questionBank.map((question) => ({
      ...question,
      bankId: `course-bank-${question.courseSlug}`,
    })),
  });
}

export function createGuestInstructorModel(): InstructorModel {
  return addPublicStudyPack(emptyPackModel(createInstructorModel()));
}
