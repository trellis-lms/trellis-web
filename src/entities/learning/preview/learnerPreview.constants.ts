import { ACCOUNT_PREVIEW_USER_IDS } from "@/entities/auth/account.constants";
export const LEARNER_PERSONAS = { MAIN: "learner", OTHER: "otherLearner", NONE: "noAccess" } as const;
export const LEARNER_IDENTITIES = {
  learner: { id: "1002", name: "Minh Anh" },
  otherLearner: { id: "1007", name: "Taylor Reed" },
  noAccess: { id: "unassigned", name: "Unassigned learner" },
} as const;
/**
 * The one place that says which class member a mock sign-in is. The instructor store seats
 * students by member id ("1002"), while the sign-in has its own id, so every student screen
 * resolves its own rows through this map and never matches the two by hand.
 */
export const LEARNER_MEMBER_IDS: Readonly<Record<string, string>> = {
  [ACCOUNT_PREVIEW_USER_IDS.MEMBER]: "1002",
  [ACCOUNT_PREVIEW_USER_IDS.SECOND_MEMBER]: "1021",
};
/** The class-member id of a sign-in; an account with no seat in the sample keeps its own id. */
export const learnerMemberId = (accountId: string): string => LEARNER_MEMBER_IDS[accountId] ?? accountId;
/**
 * Every id a learner's own rows may carry: the class-member id, and the sign-in's id for a hand-in
 * made live in this session (a sample hand-in carries the member id).
 */
export const learnerIdentityIds = (memberId: string): string[] => [
  memberId,
  ...Object.entries(LEARNER_MEMBER_IDS).flatMap(([accountId, member]) =>
    member === memberId ? [accountId] : [],
  ),
];
export const LEARNER_ACCESS = { AVAILABLE: "available", EXPIRED: "expired", REVOKED: "revoked" } as const;
export const LEARNER_OUTCOMES = { SUCCESS: "success", FAILURE: "failure", CONFLICT: "conflict" } as const;
export const LEARNER_ERRORS = {
  NOT_FOUND: "notFound",
  REQUIRED: "required",
  CONFLICT: "conflict",
  FAILURE: "failure",
  DUPLICATE: "duplicate",
  CONSENT: "consent",
} as const;
export const LEARNER_NOW = "2026-12-04T02:00:00Z";
export const LEARNER_ACTION_DELAY = 350;
