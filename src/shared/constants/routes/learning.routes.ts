/** The learner area under /learn (LMS mock). */
export const LEARNING_ROUTES = {
  learn: "/learn",
  myClasses: "/learn/classes",
  classDetail: (classId: string) => `/learn/classes/${encodeURIComponent(classId)}`,
  assignments: "/learn/assignments",
  assignment: (roundId: string) => `/learn/assignments/${encodeURIComponent(roundId)}`,
  videoAssignment: (assignmentId: string) => `/learn/assignments/video/${encodeURIComponent(assignmentId)}`,
  results: "/learn/results",
  result: (attemptId: string) => `/learn/results/${encodeURIComponent(attemptId)}`,
  review: "/learn/review",
  learnMessages: "/learn/messages",
  /** Public course page, outside the learner shell: a visitor has no sidebar. */
  catalogCourse: (courseSlug: string) => `/catalog/courses/${encodeURIComponent(courseSlug)}`,
} as const;
