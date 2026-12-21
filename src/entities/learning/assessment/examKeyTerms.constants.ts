/** What the teacher can do to the key terms of an exam. Editing them never makes a new exam revision. */
export const KEY_TERM_ACTIONS = {
  ADD: "addKeyTerm",
  EDIT: "editKeyTerm",
  REMOVE: "removeKeyTerm",
} as const;

/** Key terms are a study aid, so the limits keep one exam's list short enough to add to a review in one go. */
export const KEY_TERM_LIMITS = { TERMS: 50, WORD: 80, MEANING: 200, EXAMPLE: 300 } as const;

export const KEY_TERM_ERRORS = {
  INVALID: "keyTermInvalid",
  DUPLICATE: "keyTermDuplicate",
  LIMIT: "keyTermLimit",
} as const;

export const KEY_TERM_ID_PREFIX = "key-term-";
