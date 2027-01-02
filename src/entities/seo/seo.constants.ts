import type { SeoAttribute } from "./seo.types";

export const SEO_PATH = "/api/platform/seo";
export const SEO_SETTINGS_PATH = "/api/platform/seo/settings";
export const SEO_LIMITS = { TITLE: 70, DESCRIPTION: 170, TAGS: 20 } as const;
export const SEO_ATTRIBUTES = { NAME: "NAME", PROPERTY: "PROPERTY" } as const satisfies Record<
  SeoAttribute,
  SeoAttribute
>;
/** The meta name Bing reads its verification value from. */
export const BING_VERIFICATION_NAME = "msvalidate.01";
export const SEARCH_CONSOLE_URL = "https://search.google.com/search-console";
export const SEO_SERVER_REVALIDATE_SECONDS = 60;

export const SEO_ERROR_CODES = { CONFLICT: "SEO_SETTINGS_CONFLICT" } as const;

/** `errors[].code` of a refused save, by field; not problem codes. */
export const SEO_FIELD_REASONS = {
  INVALID_FORMAT: "INVALID_FORMAT",
  REQUIRED: "REQUIRED",
  RESERVED: "RESERVED",
  TOO_LONG: "TOO_LONG",
  TOO_MANY: "TOO_MANY",
} as const;

/** Keys of `adminAccess.seo.errors.*`. */
export const SEO_ERRORS = {
  FORBIDDEN: "forbidden",
  CONFLICT: "conflict",
  CHECK_FIELDS: "checkFields",
  FAILED: "failed",
} as const;

export const SEO_FIELD_ERRORS = {
  VERIFICATION_FORMAT: "verificationFormat",
  KEY_FORMAT: "keyFormat",
  CONTENT_FORMAT: "contentFormat",
  URL_FORMAT: "urlFormat",
  REQUIRED: "required",
  RESERVED: "reserved",
  TOO_LONG: "tooLong",
  TOO_MANY: "tooMany",
  INVALID: "invalid",
} as const;

export const SEO_FIELDS = {
  GOOGLE: "googleSiteVerification",
  BING: "bingSiteVerification",
  TAGS: "extraMetaTags",
  SHARE_IMAGE: "defaultShareImageUrl",
} as const;
