import type { components } from "@/shared/api/generated/openapi";

export type AuthTokens = components["schemas"]["AuthTokens"];
export type AuthUser = components["schemas"]["AuthenticatedUser"];
export type LoginPayload = components["schemas"]["LoginRequest"];
export type RegisterPayload = components["schemas"]["RegisterRequest"];
export type ResetPasswordPayload = components["schemas"]["ResetPasswordRequest"];

/**
 * What the BFF's login route answers: the user view and when the access token is expected to
 * lapse. The tokens themselves stay in the encrypted cookie and never reach the browser.
 */
export type SessionView = {
  user: AuthUser;
  /** ISO-8601 instant. The browser refreshes shortly before it. */
  accessExpiresAt: string;
  previousSessionReplaced: boolean;
};

/** What the BFF's refresh route answers. */
export type RefreshView = Pick<SessionView, "accessExpiresAt">;
