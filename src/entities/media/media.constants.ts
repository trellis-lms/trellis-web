export const MEDIA_API = {
  UPLOADS: "/api/media/uploads",
  COMPLETE: "/api/media/uploads/:id/complete",
  URL: "/api/media/:id/url",
} as const;

/** The backend's limits (`trellis.media.max-size`, `ExamContentRules.MAX_PICTURES`). */
export const MEDIA_LIMITS = {
  MAX_BYTES: 5 * 1024 * 1024,
  MAX_MB: 5,
  MAX_PER_EXAM: 50,
} as const;

/** A link is used only while it has this much life left, so a picture never loads a dead one. */
export const MEDIA_URL_MARGIN_MS = 10_000;

/** A saved picture's ref is its decimal id; anything else in a tag is a draft or unknown. */
export const SAVED_MEDIA_REF = /^\d{1,19}$/;

export const MEDIA_ERROR_CODES = {
  NOT_FOUND: "MEDIA_NOT_FOUND",
  REF_NOT_FOUND: "MEDIA_REF_NOT_FOUND",
  TOO_LARGE: "MEDIA_TOO_LARGE",
  TYPE_NOT_ALLOWED: "MEDIA_TYPE_NOT_ALLOWED",
  UPLOAD_INCOMPLETE: "MEDIA_UPLOAD_INCOMPLETE",
  STORAGE_UNAVAILABLE: "MEDIA_STORAGE_UNAVAILABLE",
  EXAM_TOO_MANY: "EXAM_TOO_MANY_PICTURES",
} as const;

/** Message keys of the picture errors a save can meet. */
export const MEDIA_ERROR_MESSAGES = {
  [MEDIA_ERROR_CODES.REF_NOT_FOUND]: "examBuilder.image.errors.notFound",
  [MEDIA_ERROR_CODES.TOO_LARGE]: "examBuilder.image.errors.tooLarge",
  [MEDIA_ERROR_CODES.TYPE_NOT_ALLOWED]: "examBuilder.image.errors.type",
  [MEDIA_ERROR_CODES.UPLOAD_INCOMPLETE]: "examBuilder.image.errors.upload",
  [MEDIA_ERROR_CODES.STORAGE_UNAVAILABLE]: "examBuilder.image.errors.storage",
  [MEDIA_ERROR_CODES.EXAM_TOO_MANY]: "examBuilder.image.errors.tooMany",
} as const;

/** The same refusals met while saving one question, where "the exam" would be the wrong thing to name. */
export const MEDIA_QUESTION_ERROR_MESSAGES = {
  [MEDIA_ERROR_CODES.REF_NOT_FOUND]: "examBuilder.image.errors.notFoundInQuestion",
} as const;
