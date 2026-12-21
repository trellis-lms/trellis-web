import { MESSAGE_THREAD_PARAM } from "./studio.routes";

/** The query parameter that names a deck on the review session page. */
export const REVIEW_DECK_PARAM = "deck";

/** `?more=new` on the session page asks for new words beyond today's limit. */
export const REVIEW_MORE_PARAM = "more";
export const REVIEW_MORE_NEW = "new";

/** The query parameter on a video lesson page that names the second the player should start at. */
export const VIDEO_START_PARAM = "t";

/** The learner area under /learn (LMS mock). */
export const LEARNING_ROUTES = {
  learn: "/learn",
  myClasses: "/learn/classes",
  classDetail: (classId: string) => `/learn/classes/${encodeURIComponent(classId)}`,
  assignments: "/learn/assignments",
  assignment: (roundId: string) => `/learn/assignments/${encodeURIComponent(roundId)}`,
  /** The exam page: no app shell, answering only. */
  assignmentTake: (roundId: string) => `/learn/assignments/${encodeURIComponent(roundId)}/take`,
  /** `startSeconds` makes the player seek there once it is ready, so a saved sentence opens at its place. */
  videoAssignment: (assignmentId: string, startSeconds?: number | null) =>
    `/learn/assignments/video/${encodeURIComponent(assignmentId)}${
      startSeconds === undefined || startSeconds === null
        ? ""
        : `?${VIDEO_START_PARAM}=${Math.max(0, Math.floor(startSeconds))}`
    }`,
  results: "/learn/results",
  result: (attemptId: string) => `/learn/results/${encodeURIComponent(attemptId)}`,
  review: "/learn/review",
  /** One card at a time, full screen, no app shell. `deckId` limits it to one deck. */
  reviewSession: (deckId?: string, options: { moreNew?: boolean } = {}) => {
    const params = new URLSearchParams();
    if (deckId) params.set(REVIEW_DECK_PARAM, deckId);
    if (options.moreNew) params.set(REVIEW_MORE_PARAM, REVIEW_MORE_NEW);
    const query = params.toString();
    return query ? `/learn/review/session?${query}` : "/learn/review/session";
  },
  reviewWords: "/learn/review/words",
  reviewWord: (cardId: string) => `/learn/review/words/${encodeURIComponent(cardId)}`,
  learnMessages: "/learn/messages",
  learnMessageThread: (threadId: string) =>
    `/learn/messages?${MESSAGE_THREAD_PARAM}=${encodeURIComponent(threadId)}`,
  /** Public course page, outside the learner shell: a visitor has no sidebar. */
  catalogCourse: (courseSlug: string) => `/catalog/courses/${encodeURIComponent(courseSlug)}`,
} as const;
