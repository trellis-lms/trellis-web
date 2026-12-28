import type { NextRequest, NextResponse } from "next/server";
import type { Locale } from "@/i18n/routing";
import { sessionSecrets } from "@/shared/api/backend";
import { SEAL_PURPOSES } from "@/shared/session/session.constants";
import {
  isSameSecret,
  sealExpiring,
  unsealExpiring,
  type Expiring,
  type ExpiringPurpose,
} from "@/shared/session/session.crypto";
import { hostCookieAttributes, isSecureRequest } from "@/shared/session/session.server";

const MS_PER_SECOND = 1000;
/** Long enough to choose a Google account or type a password; also the backend's link lifetime. */
const OAUTH_COOKIE_MAX_AGE_SECONDS = 10 * 60;
/** The browser follows the redirect and asks at once. */
const COMPLETION_MAX_AGE_SECONDS = 60;
/** As for the session cookie: `__Host-` needs Secure, which plain-http development does not have. */
const HOST_PREFIX = "__Host-";

/** Attempts one browser can have open at once; with the redirect limit this bounds the header. */
const MAX_PENDING_SIGN_INS = 3;
/** Its own prefix: the link and completion cookies must not be taken for attempts. */
const SIGN_IN_NAME = "trellis-oauth-try-";
/** Enough of the state to tell attempts apart; the whole state is compared inside the seal. */
const ATTEMPT_ID_LENGTH = 16;
/** A `randomToken`: anything else must not become part of a cookie name. */
const STATE_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** Between the start route and the provider's callback. */
export type PendingSignIn = {
  /** Epoch ms: a session signed in after this is newer than the attempt. */
  startedAt: number;
  state: string;
  nonce: string;
  codeVerifier: string;
  locale: Locale;
  redirect: string | null;
};

/** An existing password account that must prove itself before Google is connected to it. */
export type PendingLink = {
  /** Names this request: the page sends it back, so a newer one in another tab is noticed. */
  id: string;
  linkToken: string;
  email: string;
  redirect: string | null;
};

/** A session opened by the callback that the page has yet to take over. */
export type PendingCompletion = {
  previousSessionReplaced: boolean;
  /** The browser was signed in by then, so this sign-in was not used. */
  keptSession: boolean;
};

function sealedCookie<T extends object>(name: string, purpose: ExpiringPurpose, maxAgeSeconds: number) {
  const nameFor = (request: NextRequest) => (isSecureRequest(request) ? `${HOST_PREFIX}${name}` : name);
  return {
    async read(request: NextRequest): Promise<Expiring<T> | null> {
      const secrets = sessionSecrets();
      const value = request.cookies.get(nameFor(request))?.value;
      return secrets && value ? unsealExpiring<T>(purpose, value, secrets.all) : null;
    },

    /** `notAfter` (epoch ms) shortens the life when what the cookie holds lapses sooner. */
    async write(response: NextResponse, request: NextRequest, payload: T, notAfter?: number): Promise<void> {
      const secrets = sessionSecrets();
      if (!secrets) throw new Error("Session secret is not configured.");
      const now = Date.now();
      const latest = now + maxAgeSeconds * MS_PER_SECOND;
      const expiresAt = notAfter !== undefined && notAfter < latest ? notAfter : latest;
      const sealed = await sealExpiring(purpose, { ...payload, expiresAt }, secrets.current);
      response.cookies.set(nameFor(request), sealed, {
        ...hostCookieAttributes(request),
        maxAge: Math.max(0, Math.ceil((expiresAt - now) / MS_PER_SECOND)),
      });
    },

    clear(response: NextResponse, request: NextRequest): void {
      response.cookies.set(nameFor(request), "", { ...hostCookieAttributes(request), maxAge: 0 });
    },
  };
}

const attemptCookie = (id: string) =>
  sealedCookie<PendingSignIn>(
    `${SIGN_IN_NAME}${id}`,
    SEAL_PURPOSES.OAUTH_STATE,
    OAUTH_COOKIE_MAX_AGE_SECONDS,
  );

const attemptCookieOf = (state: string) =>
  STATE_PATTERN.test(state) ? attemptCookie(state.slice(0, ATTEMPT_ID_LENGTH)) : null;

/** The attempts this request carries, by the id in each cookie's name. */
function attemptIds(request: NextRequest): string[] {
  const prefix = isSecureRequest(request) ? `${HOST_PREFIX}${SIGN_IN_NAME}` : SIGN_IN_NAME;
  return request.cookies
    .getAll()
    .filter(({ name }) => name.startsWith(prefix))
    .map(({ name }) => name.slice(prefix.length));
}

/**
 * One cookie for each sign-in in progress, so that two tabs do not overwrite or consume each
 * other's. A callback reads and clears only the one its `state` names.
 */
export const signInCookies = {
  async read(request: NextRequest, state: string): Promise<Expiring<PendingSignIn> | null> {
    const pending = (await attemptCookieOf(state)?.read(request)) ?? null;
    return pending && isSameSecret(state, pending.state) ? pending : null;
  },

  /** Drops the attempts that lapsed, and the oldest ones beyond the cap, then adds this one. */
  async write(response: NextResponse, request: NextRequest, payload: PendingSignIn): Promise<void> {
    const others = await Promise.all(
      attemptIds(request).map(async (id) => ({ id, pending: await attemptCookie(id).read(request) })),
    );
    others.sort((left, right) => (right.pending?.startedAt ?? 0) - (left.pending?.startedAt ?? 0));
    others.forEach(({ id, pending }, index) => {
      if (!pending || index >= MAX_PENDING_SIGN_INS - 1) attemptCookie(id).clear(response, request);
    });
    await attemptCookieOf(payload.state)?.write(response, request, payload);
  },

  clear(response: NextResponse, request: NextRequest, state: string): void {
    attemptCookieOf(state)?.clear(response, request);
  },
};

export const linkCookie = sealedCookie<PendingLink>(
  "trellis-oauth-link",
  SEAL_PURPOSES.OAUTH_LINK,
  OAUTH_COOKIE_MAX_AGE_SECONDS,
);

export const completionCookie = sealedCookie<PendingCompletion>(
  "trellis-oauth-done",
  SEAL_PURPOSES.OAUTH_COMPLETION,
  COMPLETION_MAX_AGE_SECONDS,
);
