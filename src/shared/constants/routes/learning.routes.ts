import { MESSAGE_THREAD_PARAM } from "./studio.routes";

/** The query parameter that names a deck on the review session page. */
export const REVIEW_DECK_PARAM = "deck";

/** `?topic=` on the session limits it to one topic; on the word page it opens that topic's words. */
export const REVIEW_TOPIC_PARAM = "topic";
/** A language code on the session page, next to a topic: only that language's words. */
export const REVIEW_LANGUAGE_PARAM = "lang";
/** `?view=list` on the word page: every card in one table instead of the topics. */
export const REVIEW_VIEW_PARAM = "view";
export const REVIEW_VIEW_LIST = "list";

/** `?more=new` on the session page asks for new words beyond today's limit. */
export const REVIEW_MORE_PARAM = "more";
export const REVIEW_MORE_NEW = "new";

/** The query parameter on a video lesson page that names the second the player should start at. */
export const VIDEO_START_PARAM = "t";

/** `?settings=open` on the review home opens its settings. */
export const REVIEW_SETTINGS_PARAM = "settings";
export const REVIEW_SETTINGS_OPEN = "open";

/** `?source=` on the mistake practice page limits it to one source. */
export const MISTAKE_SOURCE_PARAM = "source";
/** `?origin=` on the notebook or its practice page limits it to one round, video or set. */
export const MISTAKE_ORIGIN_PARAM = "origin";
/** `?entry=` on the mistake practice page asks one entry alone. */
export const MISTAKE_ENTRY_PARAM = "entry";

/** `?attempt=` on the exam page names the attempt it opens. */
export const ATTEMPT_PARAM = "attempt";

/** The learner area under /learn (LMS mock). */
export const LEARNING_ROUTES = {
  learn: "/learn",
  myClasses: "/learn/classes",
  classDetail: (classId: string) => `/learn/classes/${encodeURIComponent(classId)}`,
  /** One post of a class; the bell knows the post, not its class. */
  classPost: (postId: string) => `/learn/classes/posts/${encodeURIComponent(postId)}`,
  liveChallenges: "/learn/live-challenges",
  /** A live challenge on the student's own screen: no app shell. */
  liveChallenge: (id: string) => `/learn/live-challenges/${encodeURIComponent(id)}`,
  assignments: "/learn/assignments",
  videoAssignments: "/learn/assignments/video",
  assignment: (roundId: string) => `/learn/assignments/${encodeURIComponent(roundId)}`,
  /** The exam page: no app shell, answering only. On the server it names the attempt it opens. */
  assignmentTake: (roundId: string, attemptId?: string) =>
    `/learn/assignments/${encodeURIComponent(roundId)}/take${
      attemptId ? `?${ATTEMPT_PARAM}=${encodeURIComponent(attemptId)}` : ""
    }`,
  /** What the student keeps after handing in: when and how, no score. */
  assignmentReceipt: (roundId: string, attemptId: string) =>
    `/learn/assignments/${encodeURIComponent(roundId)}/handed-in/${encodeURIComponent(attemptId)}`,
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
  reviewSettings: `/learn/review?${REVIEW_SETTINGS_PARAM}=${REVIEW_SETTINGS_OPEN}`,
  /** One card at a time, full screen, no app shell. `deckId` limits it to one deck. */
  reviewSession: (
    deckId?: string,
    options: { moreNew?: boolean; topic?: string; language?: string } = {},
  ) => {
    const params = new URLSearchParams();
    if (deckId) params.set(REVIEW_DECK_PARAM, deckId);
    if (options.topic) params.set(REVIEW_TOPIC_PARAM, options.topic);
    if (options.language) params.set(REVIEW_LANGUAGE_PARAM, options.language);
    if (options.moreNew) params.set(REVIEW_MORE_PARAM, REVIEW_MORE_NEW);
    const query = params.toString();
    return query ? `/learn/review/session?${query}` : "/learn/review/session";
  },
  /** A student's own question sets, written and practised alone. */
  practice: "/learn/practice",
  /** The writer: no app shell, like the teacher's exam writer it shares. */
  practiceNew: "/learn/practice/new",
  practiceSet: (setId: string) => `/learn/practice/${encodeURIComponent(setId)}`,
  reviewWords: "/learn/review/words",
  reviewWordList: `/learn/review/words?${REVIEW_VIEW_PARAM}=${REVIEW_VIEW_LIST}`,
  reviewTopic: (topic: string) => `/learn/review/words?${REVIEW_TOPIC_PARAM}=${encodeURIComponent(topic)}`,
  /** `topic` is the one the card was opened from, so its back button returns there. */
  reviewWord: (cardId: string, topic?: string) =>
    `/learn/review/words/${encodeURIComponent(cardId)}${
      topic ? `?${REVIEW_TOPIC_PARAM}=${encodeURIComponent(topic)}` : ""
    }`,
  mistakes: "/learn/mistakes",
  mistakesOf: (originKey: string) =>
    `/learn/mistakes?${MISTAKE_ORIGIN_PARAM}=${encodeURIComponent(originKey)}`,
  mistakePractice: (scope: { source?: string; origin?: string; entry?: string } = {}) => {
    const params = new URLSearchParams();
    if (scope.source) params.set(MISTAKE_SOURCE_PARAM, scope.source);
    if (scope.origin) params.set(MISTAKE_ORIGIN_PARAM, scope.origin);
    if (scope.entry) params.set(MISTAKE_ENTRY_PARAM, scope.entry);
    const query = params.toString();
    return query ? `/learn/mistakes/practice?${query}` : "/learn/mistakes/practice";
  },
  learnMessages: "/learn/messages",
  learnMessageThread: (threadId: string) =>
    `/learn/messages?${MESSAGE_THREAD_PARAM}=${encodeURIComponent(threadId)}`,
  /** Public course page, outside the learner shell: a visitor has no sidebar. */
  catalogCourse: (courseSlug: string) => `/catalog/courses/${encodeURIComponent(courseSlug)}`,
} as const;
