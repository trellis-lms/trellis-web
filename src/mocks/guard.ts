import { AUTH_ERRORS, type Permission } from "@/entities/auth/auth.constants";
import type { AuthUser } from "@/entities/auth/auth.types";
import { HTTP_STATUS } from "@/shared/constants/http";
import type { SeedUser } from "./auth.seed";
import { readMockSession } from "./mockSession";
import { mockUsers } from "./registeredUsers";
import { problem } from "./router";

export function publicUser({ password: _password, ...user }: SeedUser): AuthUser {
  return user;
}

type SessionCheck = { user: SeedUser } | { errorCode: string };

/** Reads the mock session (the cookie stand-in), never a header: no token travels in mock mode either. */
function checkSession(): SessionCheck {
  const session = readMockSession();
  const user = mockUsers().find((candidate) => candidate.id === session?.userId);
  if (!session || !user) return { errorCode: AUTH_ERRORS.UNAUTHENTICATED };
  if (session.replaced) return { errorCode: AUTH_ERRORS.SESSION_REPLACED };
  if (session.accessExpiresAt < Date.now()) return { errorCode: AUTH_ERRORS.TOKEN_EXPIRED };
  return { user };
}

/**
 * Authenticates the caller and, if given, checks one permission, answering with the real
 * backend's codes. Reproduced rather than skipped: a mock that lets everyone through teaches
 * the UI that forbidden actions succeed.
 */
export function guard(
  _request: Request,
  path: string,
  permission?: Permission,
): { user: SeedUser } | { error: Response } {
  const check = checkSession();
  if ("errorCode" in check) {
    return { error: problem(path, HTTP_STATUS.UNAUTHORIZED, check.errorCode, "Authentication is required.") };
  }
  if (permission && !check.user.permissions.includes(permission)) {
    return { error: problem(path, HTTP_STATUS.FORBIDDEN, AUTH_ERRORS.ACCESS_DENIED, "Not allowed.") };
  }
  return { user: check.user };
}
