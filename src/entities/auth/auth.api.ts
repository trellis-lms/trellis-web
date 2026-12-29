import type { Locale } from "@/i18n/routing";
import { get, post } from "@/shared/api/http";
import { HTTP_HEADERS } from "@/shared/constants/http";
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
  TemporaryPasswordPayload,
} from "./auth.types";

/** For the calls that send mail: it is written in the language of the screen that asked. */
const inLanguage = (locale: Locale) => ({
  anonymous: true,
  headers: { [HTTP_HEADERS.ACCEPT_LANGUAGE]: locale },
});

/** Thin typed wrappers over `http`. No caching, no UI. */
export const authApi = {
  register: (payload: RegisterPayload, locale: Locale) =>
    post<undefined>(AUTH_API.REGISTER, payload, inLanguage(locale)),
  resendVerification: (email: string, locale: Locale) =>
    post<undefined>(AUTH_API.RESEND_VERIFICATION, { email }, inLanguage(locale)),
  verifyEmail: (token: string) => post<undefined>(AUTH_API.VERIFY_EMAIL, { token }, { anonymous: true }),
  forgotPassword: (email: string, locale: Locale) =>
    post<undefined>(AUTH_API.FORGOT_PASSWORD, { email }, inLanguage(locale)),
  resetPassword: (payload: ResetPasswordPayload) =>
    post<undefined>(AUTH_API.RESET_PASSWORD, payload, { anonymous: true }),
  login: (payload: LoginPayload) => post<SessionView>(AUTH_API.LOGIN, payload, { anonymous: true }),
  replaceTemporaryPassword: (payload: TemporaryPasswordPayload) =>
    post<SessionView>(AUTH_API.TEMPORARY_PASSWORD, payload, { anonymous: true }),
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
