export const WORKBOOK_ACTIONS = {
  SAVE: "saveWorkbook",
  PUBLISH: "publishWorkbook",
  ARCHIVE: "archiveWorkbook",
  RUBRIC: "publishWorkbookRubric",
  PRACTICE: "practiceWorkbook",
  ASSIGN: "assignWorkbook",
} as const;
export const WORKBOOK_BLOCKS = {
  TEXT: "text",
  PASSAGE: "passage",
  TABLE: "table",
  IMAGE: "image",
  RESOURCE: "resource",
  RECALL: "recall",
  CHECKLIST: "checklist",
  QUESTION: "question",
  OPEN: "openResponse",
  EXPLANATION: "explanation",
  RUBRIC: "rubric",
} as const;
export const WORKBOOK_ERRORS = {
  ACCESS: "workbookAccess",
  STALE: "workbookStale",
  REQUIRED: "workbookRequired",
  SOURCE: "workbookSource",
  BLOCK: "workbookBlock",
  RUBRIC: "workbookRubric",
  STATE: "workbookState",
  DUPLICATE: "workbookDuplicate",
} as const;
export const SELF_REVIEW_STATES = { NONE: "notAssessed", PARTIAL: "partial", MET: "met" } as const;
export const WORKBOOK_LIMITS = {
  TITLE: 160,
  DESCRIPTION: 4000,
  BLOCKS: 100,
  CHECKS: 20,
  CRITERIA: 20,
  NOTE: 4000,
  LABEL: 300,
} as const;
export const WORKBOOK_IDS = {
  WORKBOOK: "workbook-",
  BLOCK: "workbook-block-",
  CHECK: "workbook-check-",
  RUBRIC: "workbook-rubric-",
  SESSION: "workbook-practice-",
  REQUEST: "workbook-command-",
} as const;
