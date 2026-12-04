import type { ACCOUNT_PREVIEW_ROLES } from "./account.constants";
export type AccountPreviewProfile = {
  role: (typeof ACCOUNT_PREVIEW_ROLES)[keyof typeof ACCOUNT_PREVIEW_ROLES];
  organization: "platform" | "academy";
  team: "operations" | "learning";
  scope: "global" | "personal";
  joinedAt: string;
  lastSignInAt: string;
  emailVerified: boolean;
};
