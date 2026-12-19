/** Query parameter that preselects an exam on the new-session page. */
export const NEW_SESSION_ASSESSMENT_PARAM = "assessment";
/** Query parameter that opens a tab of the exam catalog. */
export const EXAM_CATALOG_TAB_PARAM = "tab";
export const EXAM_CATALOG_TABS = { EXAMS: "exams", ROUNDS: "rounds", COURSES: "courses" } as const;
export type ExamCatalogTab = (typeof EXAM_CATALOG_TABS)[keyof typeof EXAM_CATALOG_TABS];

/** Query parameter that opens a sample exam's text in the text builder, where its games live. */
export const EXAM_SAMPLE_PARAM = "sample";

/** The instructor area under /studio (LMS mock). */
export const STUDIO_ROUTES = {
  studio: "/studio",
  studioHome: "/studio/home",
  studioSessions: "/studio/assessment-sessions",
  studioNewSession: "/studio/assessment-sessions/new",
  studioNewSessionFor: (assessmentId: string) =>
    `/studio/assessment-sessions/new?${NEW_SESSION_ASSESSMENT_PARAM}=${encodeURIComponent(assessmentId)}`,
  studioSession: (id: string, section = "overview") =>
    `/studio/assessment-sessions/${encodeURIComponent(id)}${section === "overview" ? "" : `/${encodeURIComponent(section)}`}`,
  studioNewCourse: "/studio/courses/new",
  studioQuestionImport: "/studio/question-bank/import",
  studioQuestionBank: "/studio/question-bank",
  studioNewQuestion: "/studio/question-bank/new",
  studioQuestion: (questionId: string) => `/studio/question-bank/${encodeURIComponent(questionId)}`,
  studioCohorts: "/studio/cohorts",
  studioCohort: (id: string) => `/studio/cohorts/${encodeURIComponent(id)}`,
  studioAssessments: "/studio/assessments",
  studioAssessmentFromText: "/studio/assessments/new/text",
  studioAssessmentFromSample: (key: string) =>
    `/studio/assessments/new/text?${EXAM_SAMPLE_PARAM}=${encodeURIComponent(key)}`,
  studioExamRounds: `/studio/assessments?${EXAM_CATALOG_TAB_PARAM}=${EXAM_CATALOG_TABS.ROUNDS}`,
  studioExam: (id: string) => `/studio/assessments/exams/${encodeURIComponent(id)}`,
  studioAssessmentPreview: (id: string) => `/studio/assessments/${encodeURIComponent(id)}/preview`,
  studioAttemptReviews: "/studio/assessment-reviews",
  studioAttemptReview: (id: string) => `/studio/assessment-reviews/${encodeURIComponent(id)}`,
  studioMessages: "/studio/messages",
  studioActivity: "/studio/activity",
  studioLearner: (id: string) => `/studio/learners/${encodeURIComponent(id)}`,
  studioLearners: "/studio/learners",
  studioSubmission: (id: string) => `/studio/grading/${encodeURIComponent(id)}`,
  studioAnalytics: "/studio/analytics",
  studioAssignments: "/studio/assignments",
  studioCertificates: "/studio/certificates",
  studioCourse: (courseSlug: string) => `/studio/courses/${encodeURIComponent(courseSlug)}`,
  studioVersions: (courseSlug: string) => `/studio/courses/${encodeURIComponent(courseSlug)}/versions`,
  studioPublish: (courseSlug: string) => `/studio/courses/${encodeURIComponent(courseSlug)}/publish`,
  studioAssessment: (assessmentId: string) => `/studio/assessments/${encodeURIComponent(assessmentId)}`,
} as const;
