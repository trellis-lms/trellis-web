import { endSession, startSession } from "@/entities/auth/auth.session";
import type { SeedUser } from "./auth.seed";

/**
 * The mock backend's stand-in for the BFF's httpOnly session cookie. The in-browser mock answers
 * `fetch` before it leaves the page, so the real `/api/auth/*` routes never run in mock mode; the
 * mock auth handlers mimic them instead (user view and expiry in the answer, no token anywhere)
 * and remember who is signed in here. Mock builds only, which is why a script may read it.
 */
const STORAGE_KEY = "trellis.mockSession";
const ACCESS_TTL_MS = 5 * 60_000;

/** `replaced`: the account signed in on another device, so this session is closed (single-session sign-in). */
type MockSession = { userId: string; accessExpiresAt: number; replaced?: boolean };

export function readMockSession(): MockSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const stored: unknown = raw ? JSON.parse(raw) : null;
    if (typeof stored !== "object" || stored === null) return null;
    const { userId, accessExpiresAt, replaced } = stored as Partial<MockSession>;
    return typeof userId === "string" && typeof accessExpiresAt === "number"
      ? { userId, accessExpiresAt, replaced: replaced === true }
      : null;
  } catch {
    return null;
  }
}

/** Records `userId` as signed in with a short-lived access window, so the refresh path really runs. */
export function writeMockSession(userId: string): string {
  const accessExpiresAt = Date.now() + ACCESS_TTL_MS;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ userId, accessExpiresAt }));
  return new Date(accessExpiresAt).toISOString();
}

export function clearMockSession(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}

/** Dev tools (user switcher, auto sign-in): signs `user` in without the login form, or out if undefined. */
export function switchMockUser(user: SeedUser | undefined): void {
  if (!user) {
    clearMockSession();
    endSession();
    return;
  }
  startSession(writeMockSession(user.id));
}

/**
 * Dev tools: acts out the same account signing in on another device. This session is closed the
 * way the backend closes it, so the next request answers `SESSION_REPLACED`.
 */
export function replaceMockSessionElsewhere(): void {
  const session = readMockSession();
  if (!session) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...session, replaced: true }));
}
