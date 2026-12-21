/** Explicit mock-account metadata; never used to authorize API requests or infer a real user's role. */
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { ACCOUNT_PREVIEW_ROLES, ACCOUNT_PREVIEW_USER_IDS } from "./account.constants";
import type { AccountPreviewProfile } from "./account.types";

const ACCOUNT_PROFILES: Readonly<Record<string, AccountPreviewProfile>> = {
  [ACCOUNT_PREVIEW_USER_IDS.ADMIN]: {
    role: ACCOUNT_PREVIEW_ROLES.ADMIN,
    organization: "platform",
    team: "operations",
    scope: "global",
    joinedAt: "2026-01-12T02:00:00Z",
    lastSignInAt: "2026-12-03T02:00:00Z",
    emailVerified: true,
  },
  [ACCOUNT_PREVIEW_USER_IDS.MEMBER]: {
    role: ACCOUNT_PREVIEW_ROLES.MEMBER,
    organization: "academy",
    team: "learning",
    scope: "personal",
    joinedAt: "2026-03-10T02:00:00Z",
    lastSignInAt: "2026-12-03T02:00:00Z",
    emailVerified: true,
  },
  [ACCOUNT_PREVIEW_USER_IDS.SECOND_MEMBER]: {
    role: ACCOUNT_PREVIEW_ROLES.MEMBER,
    organization: "academy",
    team: "learning",
    scope: "personal",
    joinedAt: "2026-04-02T02:00:00Z",
    lastSignInAt: "2026-12-03T02:00:00Z",
    emailVerified: true,
  },
};
export function accountPreviewProfile(userId: string): AccountPreviewProfile | undefined {
  return Object.hasOwn(ACCOUNT_PROFILES, userId) ? ACCOUNT_PROFILES[userId] : undefined;
}
export const ACCOUNT_ADMIN_CAPABILITIES = Object.values(CAPABILITIES);
export const ACCOUNT_ADMIN_GROUPS = [
  { key: "workspace", capabilities: [CAPABILITIES.PORTAL, CAPABILITIES.OVERVIEW_READ] },
  { key: "users", capabilities: [CAPABILITIES.USERS_READ, CAPABILITIES.USERS_WRITE] },
  { key: "access", capabilities: [CAPABILITIES.ACCESS_READ, CAPABILITIES.ACCESS_WRITE] },
  {
    key: "courses",
    capabilities: [CAPABILITIES.COURSE_CREATE, CAPABILITIES.GOVERNANCE_READ, CAPABILITIES.GOVERNANCE_WRITE],
  },
  { key: "privacy", capabilities: [CAPABILITIES.AUDIT_READ, CAPABILITIES.PRIVACY_READ] },
  {
    key: "operations",
    capabilities: [
      CAPABILITIES.OPERATIONS_READ,
      CAPABILITIES.OPERATIONS_REPLAY,
      CAPABILITIES.OPERATIONS_REBUILD,
      CAPABILITIES.DIAGNOSTICS_READ,
    ],
  },
  {
    key: "ai",
    capabilities: [CAPABILITIES.AI_READ, CAPABILITIES.AI_POLICY_WRITE, CAPABILITIES.AI_BUDGET_WRITE],
  },
  { key: "runs", capabilities: [CAPABILITIES.AI_RUN_WRITE, CAPABILITIES.AI_STOP] },
  {
    key: "questions",
    capabilities: [CAPABILITIES.QUESTIONS_READ, CAPABILITIES.QUESTIONS_REVIEW, CAPABILITIES.QUESTION_ANSWERS],
  },
  { key: "sources", capabilities: [CAPABILITIES.DATASETS_READ, CAPABILITIES.DATASETS_WRITE] },
  {
    key: "platform",
    capabilities: [CAPABILITIES.SETTINGS_READ, CAPABILITIES.SETTINGS_WRITE, CAPABILITIES.CAPTION_KEYS_WRITE],
  },
  { key: "announcements", capabilities: [CAPABILITIES.ANNOUNCEMENTS_READ, CAPABILITIES.ANNOUNCEMENTS_WRITE] },
] as const;
