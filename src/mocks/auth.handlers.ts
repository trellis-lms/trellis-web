import { AUTH_API, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import type { LoginPayload, RegisterPayload, ResetPasswordPayload } from "@/entities/auth/auth.types";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { SEED_USERS } from "./auth.seed";
import { MOCK_APP_CONFIG } from "./config.handlers";
import { MOCK_TOKEN, guard, issueTokens, publicUser } from "./guard";
import { json, noContent, problem, type MockRoute } from "./router";

/**
 * The recovery code the mock "emails": the mock sends no mail, so reset-password accepts this one
 * and refuses any other, which lets both outcomes be tried.
 */
export const MOCK_RECOVERY_CODE = "123456";

const passwordDisabled = () => MOCK_APP_CONFIG.authMethods?.password === false;
const methodDisabled = (path: string) =>
  problem(path, HTTP_STATUS.FORBIDDEN, AUTH_ERRORS.AUTH_METHOD_DISABLED, "This sign-in method is disabled.");

export const authRoutes: MockRoute[] = [
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.REGISTER,
    handler: async ({ request, path }) => {
      if (passwordDisabled()) return methodDisabled(path);
      const { email } = (await request.json()) as RegisterPayload;
      if (SEED_USERS.some((user) => user.email === email.trim().toLowerCase())) {
        return problem(path, HTTP_STATUS.CONFLICT, AUTH_ERRORS.USER_ALREADY_EXISTS, "User already exists.");
      }
      return noContent();
    },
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
      return code.trim() === MOCK_RECOVERY_CODE
        ? noContent()
        : problem(path, HTTP_STATUS.BAD_REQUEST, AUTH_ERRORS.ACTION_TOKEN_INVALID, "Recovery code invalid.");
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.LOGIN,
    handler: async ({ request, path }) => {
      if (passwordDisabled()) return methodDisabled(path);
      const { email, password } = (await request.json()) as LoginPayload;
      const user = SEED_USERS.find(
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
      return json(issueTokens(user));
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.REFRESH,
    handler: async ({ request, path }) => {
      const { refreshToken } = (await request.json()) as { refreshToken: string };
      const userId = refreshToken.startsWith(MOCK_TOKEN.REFRESH_PREFIX)
        ? refreshToken.slice(MOCK_TOKEN.REFRESH_PREFIX.length)
        : undefined;
      const user = SEED_USERS.find((candidate) => candidate.id === userId);
      if (!user) {
        return problem(
          path,
          HTTP_STATUS.UNAUTHORIZED,
          AUTH_ERRORS.REFRESH_TOKEN_INVALID,
          "Refresh token invalid.",
        );
      }
      return json(issueTokens(user));
    },
  },
  {
    method: HTTP_METHODS.POST,
    pattern: AUTH_API.LOGOUT,
    handler: () => noContent(),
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
