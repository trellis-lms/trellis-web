export const PACK_ACTIONS = {
  SAVE: "savePack",
  PUBLISH: "publishPack",
  ARCHIVE: "archivePack",
  SHARE: "sharePack",
  REVOKE: "revokePackShare",
  SAVE_SHARED: "saveSharedPack",
  COPY: "copyPack",
  REMOVE_SAVED: "removeSavedPack",
  PRACTICE: "practicePack",
  CLAIM: "claimGuestPractice",
} as const;
export const PACK_ITEM_KINDS = {
  QUESTION: "question",
  RESOURCE: "resource",
  RECALL: "recall",
  WORKBOOK: "workbook",
} as const;
export const PACK_RESOURCE_KINDS = { NOTE: "note", DOCUMENT: "document", LINK: "link" } as const;
export const PACK_RESOURCE_ACTIONS = {
  SAVE: "savePackResource",
  WITHDRAW: "withdrawPackResource",
  RESTORE: "restorePackResource",
} as const;
export const PACK_LICENSES = { OWNED: "authorOwned", CC0: "cc0", CC_BY: "ccBy" } as const;
export const PACK_LIMITS = {
  TITLE: 160,
  SUBJECT: 100,
  TOPIC: 100,
  ALIAS: 80,
  ITEMS: 500,
  GUEST_ITEMS: 3,
  RESOURCE_BYTES: 2 * 1024 * 1024,
  RESOURCE_TEXT: 20000,
  ACCOUNT_BYTES: 100 * 1024 * 1024,
} as const;
export const PACK_ERRORS = {
  ACCESS: "packAccess",
  STALE: "packStale",
  REQUIRED: "packRequired",
  SOURCE: "packSource",
  RESTRICTED: "packRestricted",
  RIGHTS: "packRights",
  REVOKED: "packRevoked",
  STORAGE: "packStorage",
  QUOTA: "packQuota",
  FILE: "packFile",
  CLAIM: "packClaim",
  CONFLICT: "packConflict",
} as const;
export const PACK_IDS = {
  PACK: "study-pack-",
  SHARE: "pack-share-",
  TOKEN: "shared-",
  RESOURCE: "personal-resource-",
  GUEST: "pack-guest-",
  CLAIM: "guest-claim-",
  SESSION: "pack-practice-",
  PUBLIC_OWNER: "public-study-author",
  SAMPLE_PACK: "public-study-sample",
  SAMPLE_SHARE: "trellis-open-study-sample",
  SAMPLE_BANK: "public-study-bank",
} as const;
export const PACK_STORAGE = {
  SHARES: "trellis.mock.study-pack-shares.v1",
  CLAIM: "trellis.mock.study-pack-claim.v1",
  VERSION: 1,
} as const;
export const PACK_QUERY = { SHARE: "share", CLAIM: "claim" } as const;
export const PACK_RESOURCE_CONTEXT = "personal";
export const PACK_TEXT_MIME = "text/plain";
export const PACK_SAFE_PROTOCOLS = ["https:", "http:"] as const;
