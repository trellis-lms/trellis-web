export const QUESTION_SET_SHARING_API = {
  SHARES: "/api/question-sets/:id/shares",
  SHARE: "/api/question-sets/:id/shares/:shareId",
  SHARED_WITH_ME: "/api/me/shared-question-sets",
  READ: "/api/me/question-sets/:id",
} as const;

export const SHARED_EXAM_PAGE_SIZE = 20;

export const SHARING_ERRORS = {
  REFUSED: "QUESTION_SET_SHARE_REFUSED",
  LIMIT: "QUESTION_SET_SHARE_LIMIT",
  SHARE_NOT_FOUND: "QUESTION_SET_SHARE_NOT_FOUND",
  NOT_FOUND: "QUESTION_SET_NOT_FOUND",
} as const;

/** Backend codes that have their own sentence; everything else maps by status. */
export const SHARING_ERROR_MESSAGES = {
  [SHARING_ERRORS.REFUSED]: "examSharing.dialog.refused",
  [SHARING_ERRORS.LIMIT]: "examSharing.dialog.limit",
} as const;
