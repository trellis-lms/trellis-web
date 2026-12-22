export const EDITOR_TABS = { TRANSCRIPT: "transcript", WORDS: "words" } as const;
export type EditorTab = (typeof EDITOR_TABS)[keyof typeof EDITOR_TABS];
export const isEditorTab = (value: string): value is EditorTab =>
  Object.values(EDITOR_TABS).some((tab) => tab === value);

/** Which sentences the transcript shows. Each value is also an i18n key segment. */
export const CUE_FILTERS = { ALL: "all", KEY: "key", REVIEW: "review" } as const;
export type CueFilter = (typeof CUE_FILTERS)[keyof typeof CUE_FILTERS];
export const isCueFilter = (value: string): value is CueFilter =>
  Object.values(CUE_FILTERS).some((filter) => filter === value);
