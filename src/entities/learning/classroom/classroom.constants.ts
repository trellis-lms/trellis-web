export const CLASSROOM_ACTIONS = {
  CREATE: "createClassroom",
  JOIN: "joinClassroom",
  ROUND: "openClassroomRound",
  END_ROUND: "closeClassroomRound",
  UNDERSTANDING: "reportUnderstanding",
  QUESTION: "askClassroomQuestion",
  VOTE: "voteClassroomQuestion",
  MODERATE: "moderateClassroomQuestion",
  EXIT_CONFIG: "configureExitTicket",
  EXIT: "submitExitTicket",
  CLOSE: "closeClassroom",
  REOPEN: "reopenClassroom",
} as const;
export const CLASSROOM_ROUND_KINDS = { UNDERSTANDING: "understanding", OBJECTIVE: "objective" } as const;
export const CLASSROOM_ROUND_STATES = { OPEN: "open", CLOSED: "closed" } as const;
export const CLASSROOM_JOIN_MODES = { ROSTER: "roster", CODE: "code" } as const;
export const CLASSROOM_UNDERSTANDING = { CLEAR: "clear", PARTIAL: "partial", HELP: "needHelp" } as const;
export const CLASSROOM_QUESTION_STATES = { OPEN: "open", RESOLVED: "resolved", HIDDEN: "hidden" } as const;
export const CLASSROOM_EXIT_POLICIES = { REJECT: "rejectLate", WHILE_OPEN: "whileOpen" } as const;
export const CLASSROOM_ERRORS = {
  ACCESS: "classroomAccess",
  STALE: "classroomStale",
  REQUIRED: "classroomRequired",
  STATE: "classroomState",
  LIMIT: "classroomLimit",
  CLOSED: "classroomClosed",
  DUPLICATE: "classroomDuplicate",
  SOURCE: "classroomSource",
  RATE: "classroomRate",
  POLL: "classroomPoll",
  PAYLOAD: "classroomPayload",
} as const;
export const CLASSROOM_LIMITS = {
  SESSIONS: 30,
  MINUTES: 120,
  DEFAULT_MINUTES: 45,
  ROUND_MINUTES: 15,
  ROUNDS: 20,
  PARTICIPANTS: 50,
  QUESTIONS: 20,
  TEXT: 500,
  TITLE: 160,
  EXIT_PROMPTS: 2,
  EXIT_EDITIONS: 5,
  VOTES: 5,
  COMMANDS_PER_MINUTE: 20,
  READS_PER_MINUTE: 40,
  MINUTE_MS: 60000,
  POLL_MS: 3000,
  BACKOFF_MS: 30000,
  PAYLOAD_BYTES: 32768,
  QUESTION_PAGE: 5,
  EXIT_PAGE: 3,
} as const;
export const CLASSROOM_IDS = {
  CODE: "classroom-code-",
  ROUND: ":round-",
  QUESTION: ":question-",
  EXIT: ":exit-",
} as const;

export const CLASSROOM_POLL_STATES = {
  LOADING: "loading",
  LIVE: "live",
  PAUSED: "paused",
  ERROR: "error",
  STOPPED: "stopped",
} as const;
