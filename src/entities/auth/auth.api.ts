import { get, post } from "@/shared/api/http";
import { AUTH_API } from "./auth.constants";
import type {
  AuthUser,
  LoginPayload,
  OAuthLinkPayload,
  OAuthLinkView,
  RefreshView,
  RegisterPayload,
  ResetPasswordPayload,
  SessionView,
} from "./auth.types";

/** Thin typed wrappers over `http`. No caching, no UI. */
export const authApi = {
  register: (payload: RegisterPayload) => post<undefined>(AUTH_API.REGISTER, payload, { anonymous: true }),
  verifyEmail: (token: string) => post<undefined>(AUTH_API.VERIFY_EMAIL, { token }, { anonymous: true }),
  forgotPassword: (email: string) =>
    post<undefined>(AUTH_API.FORGOT_PASSWORD, { email }, { anonymous: true }),
  resetPassword: (payload: ResetPasswordPayload) =>
    post<undefined>(AUTH_API.RESET_PASSWORD, payload, { anonymous: true }),
  login: (payload: LoginPayload) => post<SessionView>(AUTH_API.LOGIN, payload, { anonymous: true }),
  // `/api/auth/{refresh,logout}` are the BFF's own routes: the refresh token is in the cookie, so
  // the body is empty (but JSON, which those routes require).
  refresh: () => post<RefreshView>(AUTH_API.REFRESH, {}, { anonymous: true }),
  logout: () => post<undefined>(AUTH_API.LOGOUT, {}, { anonymous: true }),
  completeOAuth: () => post<SessionView>(AUTH_API.OAUTH_COMPLETION, {}, { anonymous: true }),
  oauthLink: (signal?: AbortSignal) => get<OAuthLinkView>(AUTH_API.OAUTH_LINK, { signal, anonymous: true }),
  linkOAuth: (payload: OAuthLinkPayload) =>
    post<SessionView>(AUTH_API.OAUTH_LINK, payload, { anonymous: true }),
  me: (signal?: AbortSignal) => get<AuthUser>(AUTH_API.ME, { signal }),
};
