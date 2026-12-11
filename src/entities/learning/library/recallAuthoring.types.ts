export const PERSONAL_RECALL_KIND = "concept";
export const RECALL_FORMS = {
  TERM: "termDefinition",
  CONCEPT: "concept",
  HIDDEN: "hidden",
  ORDERED: "ordered",
} as const;
export const RECALL_AUTHOR_ACTIONS = { SAVE: "recallAuthorSave", REMOVE: "recallAuthorRemove" } as const;
export type RecallDraft = {
  subject: string;
  form: (typeof RECALL_FORMS)[keyof typeof RECALL_FORMS];
  prompt: string;
  answer: string;
  steps: string[];
};
export type PersonalRecall = {
  contentRevision: number;
  versions: (RecallDraft & { number: number; term: string; meaning: string; example: string })[];
};
export type RecallAuthorCommand = { commandId: string; itemId: string | null; expectedRevision: number } & (
  | { kind: typeof RECALL_AUTHOR_ACTIONS.SAVE; draft: RecallDraft }
  | { kind: typeof RECALL_AUTHOR_ACTIONS.REMOVE }
);
