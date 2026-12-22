export const PERSONAL_CLASS_ACTIONS = {
  CREATE: "create",
  EDIT: "edit",
  ARCHIVE: "archive",
  RESTORE: "restore",
  INVITE: "invite",
  REVOKE_INVITE: "revokeInvite",
  REMOVE_MEMBER: "removeMember",
} as const;
export const CLASS_INVITATION_STATES = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  EXPIRED: "expired",
  REVOKED: "revoked",
} as const;
export const CLASS_CLOCKS = { INITIAL: "2026-12-03T02:00:00Z", LATER: "2026-12-13T02:00:00Z" } as const;
export const CLASS_INVITE_LIFETIME_DAYS = 7;
export const MILLISECONDS_PER_DAY = 86400000;
export const PERSONAL_CLASS_LIMITS = { NAME: 120, DESCRIPTION: 1000 } as const;
/** No 0/O, 1/I or L: a code read aloud or copied from a board must not be ambiguous. */
export const INVITE_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const INVITE_CODE_LENGTH = 6;
export const INVITE_CODE_GROUP = 3;
export const INVITE_CODE_SEPARATOR = "-";
// Multiplier and increment of a 32-bit linear congruential step: the mock needs spread, not secrecy.
export const INVITE_CODE_LCG = { MULTIPLIER: 1664525, INCREMENT: 1013904223, MODULUS: 4294967296 } as const;
