/**
 * When the browser rotates the access token ahead of its expiry. The rule lives here only.
 */

/** The BFF's expiry is an estimate (the backend sends none), so leave room for clock skew. */
const MAX_EARLY_MS = 60_000;
/** A short-lived token keeps most of its life: a fixed margin would make a new one due at once. */
const EARLY_SHARE_OF_LIFETIME = 0.25;

/**
 * Epoch ms from which a token received at `receivedAt` is due for refresh. Null when its expiry is
 * already past on this browser's clock (the clock is ahead): then only a refused request refreshes.
 */
export function refreshDueAt(expiresAt: number, receivedAt: number): number | null {
  const lifetime = expiresAt - receivedAt;
  if (!(lifetime > 0)) return null;
  return expiresAt - Math.min(MAX_EARLY_MS, lifetime * EARLY_SHARE_OF_LIFETIME);
}
