export const IMPORT_FORMATS = { TEXT: "text", JSON: "json" } as const;
export const IMPORT_LIMITS = {
  ROWS: 500,
  SOURCE_BYTES: 10 * 1024 * 1024,
  ACCOUNT_BYTES: 100 * 1024 * 1024,
  PAGE_SIZE: 20,
  TEXT_FIELD: 20000,
} as const;
export const IMPORT_SCHEMA_VERSION = 1;
export const IMPORT_FILE_ACCEPT = ".txt,.json,text/plain,application/json";
export const IMPORT_ERRORS = {
  EMPTY: "emptySource",
  SIZE: "sourceSize",
  ROWS: "rowLimit",
  TYPE: "fileType",
  READ: "fileRead",
  JSON: "jsonSyntax",
  SCHEMA: "schemaVersion",
  STRUCTURE: "structure",
  KIND: "unsupportedKind",
  LOCAL_ID: "localId",
  DUPLICATE_ID: "duplicateId",
  DUPLICATE: "duplicateContent",
  GROUP: "groupReference",
  FIELD: "field",
  MISSING: "answerMissing",
  CONFLICT: "answerConflict",
  UNKNOWN: "answerUnknown",
  QUESTION: "invalidQuestion",
  POINTS: "points",
  OPTIONS: "options",
  MANUAL: "manualPolicy",
  ACCESS: "access",
  STALE: "stale",
  CONFIRM: "confirm",
  SELECTION: "selection",
  RETRY: "retryConflict",
  QUOTA: "quota",
  CLOCK: "clock",
  CONTEXT: "contextChanged",
} as const;
export const IMPORT_FIELDS = {
  PROMPT: "prompt",
  POINTS: "points",
  TOPIC: "topic",
  SUBJECT: "subject",
  ANSWER: "answer",
  EXPLANATION: "explanation",
  LANGUAGE: "contentLanguage",
  DIFFICULTY: "difficulty",
  MANUAL: "manualGrading",
  GROUP: "groupId",
  ACCEPTED: "acceptedAnswers",
  PASSAGE: "passage",
} as const;
export const IMPORT_FILTERS = { ALL: "all", ERRORS: "errors", VALID: "valid" } as const;
export const IMPORT_ROW_PREFIX = "import-row-";
export const IMPORT_RECEIPT_PREFIX = "content-import-";

export const IMPORT_DEFAULTS = { POINTS: 1 } as const;
export const IMPORT_ENCODINGS = { UTF8: "utf-8" } as const;
export const IMPORT_EXTENSIONS = { TEXT: "txt", JSON: "json" } as const;
export const IMPORT_TEXT_CONTROLS = { UPPER_BOUND: 32, TAB: 9, LF: 10, CR: 13 } as const;
