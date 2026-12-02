import {
  ACCOUNT_STATES,
  ACTOR_ID,
  CAPABILITIES,
  PREVIEW_NOW,
  RECIPIENT_ID,
  ROLE_IDS,
  SCOPE_IDS,
} from "./identityAdmin.constants";
import type { AdminRole, PreviewModel } from "./identityAdmin.types";

// UI read models until the identity administration and scoped access contracts are available.
// Replace these fixtures with generated contract-backed adapters when those workflows are integrated.
export const ADMIN_ROLES: readonly AdminRole[] = [
  { id: ROLE_IDS.ADMIN, capabilities: Object.values(CAPABILITIES) },
  { id: ROLE_IDS.INSTRUCTOR, capabilities: [CAPABILITIES.COURSE_CREATE] },
  {
    id: ROLE_IDS.AUDITOR,
    capabilities: [
      CAPABILITIES.PORTAL,
      CAPABILITIES.USERS_READ,
      CAPABILITIES.ACCESS_READ,
      CAPABILITIES.AUDIT_READ,
      CAPABILITIES.OVERVIEW_READ,
      CAPABILITIES.GOVERNANCE_READ,
      CAPABILITIES.PRIVACY_READ,
      CAPABILITIES.SETTINGS_READ,
      CAPABILITIES.ANNOUNCEMENTS_READ,
      CAPABILITIES.OPERATIONS_READ,
      CAPABILITIES.AI_READ,
      CAPABILITIES.QUESTIONS_READ,
      CAPABILITIES.DATASETS_READ,
    ],
  },
];
export const ADMIN_SCOPES = [SCOPE_IDS.GLOBAL, SCOPE_IDS.ACADEMY, SCOPE_IDS.LAB] as const;
export function createPreviewModel(): PreviewModel {
  return {
    users: [
      {
        id: ACTOR_ID,
        name: "Alex Morgan",
        email: "alex@example.test",
        state: ACCOUNT_STATES.ACTIVE,
        scope: SCOPE_IDS.GLOBAL,
        createdAt: "2026-10-01T08:00:00Z",
      },
      {
        id: RECIPIENT_ID,
        name: "Minh Anh",
        email: "minhanh@example.test",
        state: ACCOUNT_STATES.ACTIVE,
        scope: SCOPE_IDS.ACADEMY,
        createdAt: "2026-11-12T08:00:00Z",
      },
      {
        id: "1003",
        name: "Lin Wei",
        email: "lin@example.test",
        state: ACCOUNT_STATES.ACTIVE,
        scope: SCOPE_IDS.LAB,
        createdAt: "2026-11-15T08:00:00Z",
      },
      {
        id: "1004",
        name: "Jamie Park",
        email: "jamie@example.test",
        state: ACCOUNT_STATES.INVITED,
        scope: SCOPE_IDS.ACADEMY,
        createdAt: "2026-11-29T08:00:00Z",
      },
      {
        id: "1005",
        name: "Sam Rivera",
        email: "sam@example.test",
        state: ACCOUNT_STATES.SUSPENDED,
        scope: SCOPE_IDS.ACADEMY,
        createdAt: "2026-11-20T08:00:00Z",
      },
      {
        id: "1006",
        name: "Noor Ali",
        email: "noor@example.test",
        state: ACCOUNT_STATES.ACTIVE,
        scope: SCOPE_IDS.ACADEMY,
        createdAt: "2026-11-22T08:00:00Z",
      },
      {
        id: "1007",
        name: "Taylor Reed",
        email: "taylor@example.test",
        state: ACCOUNT_STATES.ACTIVE,
        scope: SCOPE_IDS.LAB,
        createdAt: "2026-11-24T08:00:00Z",
      },
    ],
    grants: [
      {
        id: "grant-admin",
        userId: ACTOR_ID,
        role: ROLE_IDS.ADMIN,
        scope: SCOPE_IDS.GLOBAL,
        expiresAt: null,
        revoked: false,
      },
      {
        id: "grant-auditor",
        userId: "1003",
        role: ROLE_IDS.AUDITOR,
        scope: SCOPE_IDS.LAB,
        expiresAt: null,
        revoked: false,
      },
      {
        id: "grant-instructor",
        userId: "1006",
        role: ROLE_IDS.INSTRUCTOR,
        scope: SCOPE_IDS.ACADEMY,
        expiresAt: null,
        revoked: false,
      },
    ],
    sessions: [
      {
        id: "session-1",
        userId: RECIPIENT_ID,
        device: "Chrome · macOS",
        lastActiveAt: PREVIEW_NOW,
        revoked: false,
      },
      {
        id: "session-2",
        userId: RECIPIENT_ID,
        device: "Safari · iPhone",
        lastActiveAt: "2026-12-01T08:15:00Z",
        revoked: false,
      },
      {
        id: "session-3",
        userId: ACTOR_ID,
        device: "Firefox · Linux",
        lastActiveAt: PREVIEW_NOW,
        revoked: false,
      },
    ],
    audit: [],
    events: [],
    sequence: 2000,
    revision: 1,
  };
}
