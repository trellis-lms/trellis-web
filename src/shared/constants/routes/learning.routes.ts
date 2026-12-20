import { MESSAGE_THREAD_PARAM } from "./studio.routes";

/** The query parameter that names a deck on the review session page. */
export const REVIEW_DECK_PARAM = "deck";

/** The learner area under /learn (LMS mock). */
export const LEARNING_ROUTES = {
  learn: "/learn",
  myClasses: "/learn/classes",
  classDetail: (classId: string) => `/learn/classes/${encodeURIComponent(classId)}`,
  assignments: "/learn/assignments",
  assignment: (roundId: string) => `/learn/assignments/${encodeURIComponent(roundId)}`,
  /** The exam page: no app shell, answering only. */
  assignmentTake: (roundId: string) => `/learn/assignments/${encodeURIComponent(roundId)}/take`,
  videoAssignment: (assignmentId: string) => `/learn/assignments/video/${encodeURIComponent(assignmentId)}`,
  results: "/learn/results",
  result: (attemptId: string) => `/learn/results/${encodeURIComponent(attemptId)}`,
  review: "/learn/review",
  /** One card at a time, full screen, no app shell. `deckId` limits it to one deck. */
  reviewSession: (deckId?: string) =>
    deckId
      ? `/learn/review/session?${REVIEW_DECK_PARAM}=${encodeURIComponent(deckId)}`
      : "/learn/review/session",
  learnMessages: "/learn/messages",
  learnMessageThread: (threadId: string) =>
    `/learn/messages?${MESSAGE_THREAD_PARAM}=${encodeURIComponent(threadId)}`,
  /** Public course page, outside the learner shell: a visitor has no sidebar. */
  catalogCourse: (courseSlug: string) => `/catalog/courses/${encodeURIComponent(courseSlug)}`,
} as const;
