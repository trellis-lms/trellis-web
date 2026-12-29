import type { components } from "@/shared/api/generated/openapi";

export type AuthTokens = components["schemas"]["AuthTokens"];
export type AuthUser = components["schemas"]["AuthenticatedUser"];
export type LoginPayload = components["schemas"]["LoginRequest"];
export type RegisterPayload = components["schemas"]["RegisterRequest"];
export type TemporaryPasswordPayload = components["schemas"]["TemporaryPasswordRequest"];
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
  /** A Google sign-in that found the browser already signed in and left that session in place. */
  keptSession?: boolean;
};

/** What the BFF's refresh route answers. */
export type RefreshView = Pick<SessionView, "accessExpiresAt">;

export type OAuthLinkPayload = { id: string; password: string };

/** What the BFF tells the account-linking page; the link token stays in its cookie. */
export type OAuthLinkView = {
  /** Which request this is; sent back with the password. */
  id: string;
  email: string;
  /** Same-origin path to return to, already checked; null for the usual landing. */
  redirect: string | null;
};
