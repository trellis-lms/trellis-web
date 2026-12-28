/** Query parameter that preselects an exam on the new-session page. */
export const NEW_SESSION_ASSESSMENT_PARAM = "assessment";
/** The class an assign form (or the exam list that leads to it) starts with. */
export const NEW_SESSION_CLASS_PARAM = "class";
/** Query parameter that opens one message thread on the messages page (shared by both areas). */
export const MESSAGE_THREAD_PARAM = "thread";
/** Query parameter that opens a tab of the exam catalog. */
export const EXAM_CATALOG_TAB_PARAM = "tab";
export const EXAM_CATALOG_TABS = { EXAMS: "exams", ROUNDS: "rounds", SHARED: "shared" } as const;
export type ExamCatalogTab = (typeof EXAM_CATALOG_TABS)[keyof typeof EXAM_CATALOG_TABS];

/** Query parameter that opens a sample exam's text in the text builder, where its games live. */
export const EXAM_QUESTIONS_PARAM = "questions";
export const EXAM_SAMPLE_PARAM = "sample";

/** The instructor area under /studio (LMS mock). */
/** Opens the class list with its "new class" form already open. */
export const NEW_CLASS_PARAM = "new";
export const ASSIGN_LESSON_PARAM = "assign";

/** Query parameters that open the score table on one assigned exam or one class. */
export const GRADEBOOK_EXAM_PARAM = "exam";
export const GRADEBOOK_CLASS_PARAM = "class";

export const STUDIO_ROUTES = {
  studio: "/studio",
  studioHome: "/studio/home",
  studioSessions: "/studio/assessment-sessions",
  studioNewSession: "/studio/assessment-sessions/new",
  studioNewSessionFor: (assessmentId: string, classId?: string) =>
    `/studio/assessment-sessions/new?${NEW_SESSION_ASSESSMENT_PARAM}=${encodeURIComponent(assessmentId)}${
      classId ? `&${NEW_SESSION_CLASS_PARAM}=${encodeURIComponent(classId)}` : ""
    }`,
  /** The exam list in "pick an exam for this class" mode: each exam leads on to the assign form. */
  studioAssessmentsForClass: (classId: string) =>
    `/studio/assessments?${NEW_SESSION_CLASS_PARAM}=${encodeURIComponent(classId)}`,
  /** The rounds list opened on one exam. */
  studioSessionsOfExam: (assessmentId: string) =>
    `/studio/assessment-sessions?${NEW_SESSION_ASSESSMENT_PARAM}=${encodeURIComponent(assessmentId)}`,
  studioSession: (id: string, section = "overview") =>
    `/studio/assessment-sessions/${encodeURIComponent(id)}${section === "overview" ? "" : `/${encodeURIComponent(section)}`}`,
  /** One student's paper in a round, opened from the round's results. */
  studioSessionPaper: (sessionId: string, attemptId: string) =>
    `/studio/assessment-sessions/${encodeURIComponent(sessionId)}/papers/${encodeURIComponent(attemptId)}`,
  /** A paper by its own id, for the rounds on the server. */
  studioPaper: (attemptId: string) => `/studio/assessment-sessions/papers/${encodeURIComponent(attemptId)}`,
  /** Every student's score in every assigned exam. */
  studioGradebook: "/studio/results",
  studioGradebookOfRound: (roundId: string) =>
    `/studio/results?${GRADEBOOK_EXAM_PARAM}=${encodeURIComponent(roundId)}`,
  studioGradebookOfClass: (classId: string) =>
    `/studio/results?${GRADEBOOK_CLASS_PARAM}=${encodeURIComponent(classId)}`,
  studioQuestionImport: "/studio/question-bank/import",
  studioQuestionBank: "/studio/question-bank",
  studioNewQuestion: "/studio/question-bank/new",
  studioQuestion: (questionId: string) => `/studio/question-bank/${encodeURIComponent(questionId)}`,
  studioCohorts: "/studio/cohorts",
  studioNewCohort: `/studio/cohorts?${NEW_CLASS_PARAM}=1`,
  studioCohort: (id: string) => `/studio/cohorts/${encodeURIComponent(id)}`,
  studioLiveChallenges: "/studio/live-challenges",
  /** The teacher's control page of a live challenge, and its results afterwards: no app shell. */
  studioLiveChallenge: (id: string) => `/studio/live-challenges/${encodeURIComponent(id)}`,
  /** What the class sees on the projector. */
  studioLiveChallengeScreen: (id: string) => `/studio/live-challenges/${encodeURIComponent(id)}/screen`,
  studioAssessments: "/studio/assessments",
  studioAssessmentFromText: "/studio/assessments/new/text",
  studioExamFromQuestions: (ids: readonly string[]) =>
    `/studio/assessments/new/text?${EXAM_QUESTIONS_PARAM}=${ids.map(encodeURIComponent).join(",")}`,
  studioAssessmentFromSample: (key: string) =>
    `/studio/assessments/new/text?${EXAM_SAMPLE_PARAM}=${encodeURIComponent(key)}`,
  studioExamRounds: `/studio/assessments?${EXAM_CATALOG_TAB_PARAM}=${EXAM_CATALOG_TABS.ROUNDS}`,
  /** Exams other people shared with the reader, and one of them, read-only. */
  studioSharedExams: `/studio/assessments?${EXAM_CATALOG_TAB_PARAM}=${EXAM_CATALOG_TABS.SHARED}`,
  studioSharedExam: (id: string) => `/studio/assessments/shared/${encodeURIComponent(id)}`,
  studioExam: (id: string) => `/studio/assessments/exams/${encodeURIComponent(id)}`,
  studioExamRevise: (id: string) => `/studio/assessments/exams/${encodeURIComponent(id)}/edit`,
  studioExamCopy: (id: string) => `/studio/assessments/exams/${encodeURIComponent(id)}/copy`,
  studioAttemptReviews: "/studio/assessment-reviews",
  studioAttemptReview: (id: string) => `/studio/assessment-reviews/${encodeURIComponent(id)}`,
  studioVideoLessons: "/studio/video-lessons",
  studioNewVideoLesson: "/studio/video-lessons/new",
  studioVideoLesson: (id: string) => `/studio/video-lessons/${encodeURIComponent(id)}`,
  studioEditVideoLesson: (id: string) => `/studio/video-lessons/${encodeURIComponent(id)}/edit`,
  /** The lesson with its assign dialog already open. */
  studioAssignVideoLesson: (id: string) =>
    `/studio/video-lessons/${encodeURIComponent(id)}?${ASSIGN_LESSON_PARAM}=1`,
  studioMessages: "/studio/messages",
  studioMessageThread: (threadId: string) =>
    `/studio/messages?${MESSAGE_THREAD_PARAM}=${encodeURIComponent(threadId)}`,
  /** The teacher's inbox: the bell's "See all" in the teaching area. */
  studioNotifications: "/studio/notifications",
  studioActivity: "/studio/activity",
  studioLearner: (id: string) => `/studio/learners/${encodeURIComponent(id)}`,
  studioLearners: "/studio/learners",
  studioSubmission: (id: string) => `/studio/grading/${encodeURIComponent(id)}`,
} as const;
