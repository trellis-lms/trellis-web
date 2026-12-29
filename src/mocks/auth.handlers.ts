import { AUTH_API, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import type {
  LoginPayload,
  RefreshView,
  RegisterPayload,
  ResetPasswordPayload,
  SessionView,
} from "@/entities/auth/auth.types";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { SESSION_ERRORS } from "@/shared/session/session.constants";
import { MOCK_APP_CONFIG } from "./config.handlers";
import { guard, publicUser } from "./guard";
import { clearMockSession, readMockSession, writeMockSession } from "./mockSession";
import { mockUsers, registerMockUser } from "./registeredUsers";
import { json, noContent, problem, type MockRoute } from "./router";

/**
 * The recovery code the mock "emails": the mock sends no mail, so reset-password accepts this one
 * and refuses any other, which lets both outcomes be tried.
 */
export const MOCK_RECOVERY_CODE = "123456";

const passwordDisabled = () => !MOCK_APP_CONFIG.authMethods.password;
const methodDisabled = (path: string) =>
  problem(path, HTTP_STATUS.FORBIDDEN, AUTH_ERRORS.AUTH_METHOD_DISABLED, "This sign-in method is disabled.");

export const authRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.REGISTER,
    handler: async ({ request, path }) => {
      if (passwordDisabled()) return methodDisabled(path);
      const payload = (await request.json()) as RegisterPayload;
      // The answer never says whether the address is taken; only the mail does, and the mock sends none.
      const taken = mockUsers().some((user) => user.email === payload.email.trim().toLowerCase());
      if (!taken) registerMockUser(payload);
      return new Response(null, { status: HTTP_STATUS.ACCEPTED });
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.RESEND_VERIFICATION,
    handler: ({ path }) => (passwordDisabled() ? methodDisabled(path) : noContent()),
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.VERIFY_EMAIL,
    handler: async ({ request, path }) => {
      const { token } = (await request.json()) as { token: string };
      return token.trim()
        ? noContent()
        : problem(path, HTTP_STATUS.BAD_REQUEST, AUTH_ERRORS.ACTION_TOKEN_INVALID, "Token invalid.");
    },
  },
  {
    // Same answer whether or not the email has an account, as the backend does.
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.FORGOT_PASSWORD,
    handler: ({ path }) => {
      if (passwordDisabled()) return methodDisabled(path);
      return noContent();
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.RESET_PASSWORD,
    handler: async ({ request, path }) => {
      if (passwordDisabled()) return methodDisabled(path);
      const { code } = (await request.json()) as ResetPasswordPayload;
      if (code.trim() !== MOCK_RECOVERY_CODE) {
        return problem(
          path,
          HTTP_STATUS.BAD_REQUEST,
          AUTH_ERRORS.ACTION_TOKEN_INVALID,
          "Recovery code invalid.",
        );
      }
      // The real route drops the cookie too: a reset ends the account's sessions.
      clearMockSession();
      return noContent();
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.LOGIN,
    handler: async ({ request, path }) => {
      if (passwordDisabled()) return methodDisabled(path);
      const { email, password } = (await request.json()) as LoginPayload;
      const user = mockUsers().find(
        (candidate) => candidate.email === email.trim().toLowerCase() && candidate.password === password,
      );
      // Same answer for unknown email and wrong password: a difference would confirm which emails exist.
      if (!user) {
        return problem(
          path,
          HTTP_STATUS.UNAUTHORIZED,
          AUTH_ERRORS.INVALID_CREDENTIALS,
          "Invalid credentials.",
        );
      }
      const view: SessionView = {
        user: publicUser(user),
        accessExpiresAt: writeMockSession(user.id),
        // The mock keeps one browser's session, so there is never another device to replace.
        previousSessionReplaced: false,
      };
      return json(view);
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.REFRESH,
    handler: ({ path }) => {
      const session = readMockSession();
      const user = mockUsers().find((candidate) => candidate.id === session?.userId);
      if (!user) {
        clearMockSession();
        return problem(path, HTTP_STATUS.UNAUTHORIZED, SESSION_ERRORS.NO_SESSION, "No session.");
      }
      const view: RefreshView = { accessExpiresAt: writeMockSession(user.id) };
      return json(view);
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.LOGOUT,
    handler: () => {
      clearMockSession();
      return noContent();
    },
  },
  {
    method: HTTP_METHODS.GET,
    pattern: AUTH_API.ME,
    handler: ({ request, path }) => {
      const result = guard(request, path);
      return "error" in result ? result.error : json(publicUser(result.user));
    },
  },
];
