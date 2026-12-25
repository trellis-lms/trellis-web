export const CLASS_POST_ACTIONS = {
  CREATE: "create",
  EDIT: "edit",
  PUBLISH: "publish",
  PIN: "pin",
  DELETE: "delete",
} as const;

/** What only a class post can be refused for. Each value is also an i18n key segment. */
export const CLASS_POST_ERRORS = { PIN_LIMIT: "pinLimit" } as const;
export type ClassPostError = (typeof CLASS_POST_ERRORS)[keyof typeof CLASS_POST_ERRORS];
