/** What the encrypted cookie holds. Never leaves the server. */
export type SessionPayload = {
  accessToken: string;
  /** Epoch milliseconds the BFF expects the access token to lapse; the backend sends no expiry. */
  accessExpiresAt: number;
  refreshToken: string;
  /** Epoch ms of the sign-in that opened the session; a refresh keeps it. */
  signedInAt?: number;
};
