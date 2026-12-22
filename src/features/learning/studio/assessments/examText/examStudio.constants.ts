/** The dialogs the exam builder opens, one at a time. */
export const EXAM_DIALOGS = { POINTS: "points", INFO: "info", BANK: "bank", SUMMARY: "summary" } as const;
export type ExamDialog = (typeof EXAM_DIALOGS)[keyof typeof EXAM_DIALOGS];

/** How a saved exam opens in the editor: its next version, or a new exam from its questions. */
export const EXAM_FROM_SAVED = { REVISE: "revise", COPY: "copy" } as const;
export type ExamFromSavedMode = (typeof EXAM_FROM_SAVED)[keyof typeof EXAM_FROM_SAVED];
