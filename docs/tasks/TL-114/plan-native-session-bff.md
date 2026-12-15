# TL-114 / TL-115 — Native session held by the BFF, verified end to end

Status: Planned 2026-12-15 (Sprint 01). Jira: TL-114 (FE), TL-115 (QA).
Builds on TL-112: the sign-in, registration and recovery pages already work against the real
backend, and the native Playwright lifecycle passed there with mocks off. TL-113 is Done.

## 1. Decision (owner, 2026-12-15)

The BFF holds both tokens, and browser JavaScript never sees either one. This is the
backend-for-frontend pattern of the OAuth browser-based-apps BCP, and the model DataHub uses: its
Play frontend keeps the GMS session token inside an httpOnly session cookie and adds the bearer
header when it proxies a request. Trellis improves on DataHub in four places:

- the session cookie is encrypted, not only signed;
- `Secure` is the default;
- unsafe methods require a same-site Origin;
- logout revokes the session on the backend, and the access token is refreshed with rotation.

Rejected: tokens in `localStorage` (today: any XSS reads the long-lived refresh token), and an
access token kept in JS memory (XSS can still steal it).

## 2. Today against TL-114

| Criterion                                  | Today                                                                                                                 | Gap                                           |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| Real sign-in and protected state           | Works (TL-112).                                                                                                       | Re-verify.                                    |
| Secure session handling, no exposed tokens | `entities/auth/auth.session.ts` keeps both tokens in `localStorage`; `http.ts` adds the bearer header in the browser. | The whole topic of this ticket.               |
| Refresh, including concurrent              | Single-flight refresh in `shared/api/http.ts` on a stale-token 401.                                                   | Moves into the BFF.                           |
| 401/403/expiry                             | `getApiErrorMessage`, `useApiErrorHandler`.                                                                           | Verify against the new flow.                  |
| Protected routes                           | `RequireAuth`, client-side only.                                                                                      | Gate in the Next middleware (`src/proxy.ts`). |
| Logout                                     | Backend call plus local clear.                                                                                        | Revoke on the backend, then clear the cookie. |

## 3. Design (TL-114, trellis-web)

1. **Session cookie.** It is named `__Host-trellis-session` (a constant).
   - Attributes: `HttpOnly; Secure; SameSite=Lax; Path=/`. On plain-http localhost `Secure` and the `__Host-` prefix cannot be used, so dev uses a documented fallback name. The name is chosen in one place.
   - Value: `{ accessToken, accessExpiresAt, refreshToken }`, encrypted and authenticated with AES-256-GCM through WebCrypto, so it runs on Node and on Cloudflare Workers alike.
   - Key: from the server-only env var `TRELLIS_SESSION_SECRET`, read next to `TRELLIS_BACKEND_URL` in `shared/api/backend.ts`. The app fails closed with 503 when the key is missing. Key rotation is planned for, by accepting an optional previous key for decryption.
   - The cookie stays stateless, so no session store is needed at the edge. Check the cookie stays under 4 KB with real tokens.
2. **Auth route handlers** under `app/api/auth/` handle login, refresh, logout, and the native register/verify/forgot/reset calls that return tokens.
   - Each calls the backend, writes or clears the cookie, and returns only the user view (never a token).
   - Login and refresh responses from the backend are consumed on the server.
3. **Proxy** (`app/api/[...path]/route.ts`):
   - Decrypt the cookie and add `Authorization: Bearer <accessToken>`. The proxy itself never refreshes.
   - Never forward the session cookie to the backend, and never pass a backend `Set-Cookie` through.
   - A client-supplied `Authorization` header is dropped, so the browser cannot inject a token.
   - The preview header `Trellis-Preview` (TL-169) keeps passing through.
4. **Refresh is coordinated by the browser, not by parallel proxy calls.** The backend treats a reused refresh token as replay and revokes the session, and Worker isolates or instances cannot share a lock. So:
   - Login and refresh responses give the client the non-secret `accessExpiresAt`.
   - The client refreshes shortly before expiry, and on a 401 with the stale-token code, by calling `POST /api/auth/refresh`.
   - Calls are single-flight inside a tab, and serialized across tabs with the Web Locks API (`navigator.locks.request`). After the lock, the client re-reads the expiry, so a second tab that waited does not refresh again.
   - Then the original request is retried once.
   - Record this choice in the decision record. It answers TL-112 decision 1 with the encrypted-cookie option (no session table). The alternative was an opaque cookie plus a server-side session store; it gives instant revocation and no cookie crypto, but needs a store reachable from the BFF (Workers KV or a backend endpoint). It was not chosen because the project runs locally only and the web deploys to Workers. Revisit at go-live (TL-170).
5. **CSRF.**
   - Every unsafe method on `/api/**` requires `Origin` (or `Sec-Fetch-Site: same-origin`) matching the app origin, otherwise 403.
   - Auth routes also require `Content-Type: application/json`.
   - `SameSite=Lax` is the second layer.
6. **Client.**
   - `auth.session.ts` keeps no tokens. It holds only "signed in" state derived from `useMe()`.
   - `http.ts` stops adding the bearer header. Its single-flight refresh now calls `/api/auth/refresh` under the Web Lock (point 4). On a final 401, the client goes to sign-in.
   - Update the AGENTS.md "Auth" section and the data-pipeline description in the same change.
7. **Route gating.** `src/proxy.ts` redirects `(protected)` routes to sign-in (keeping the locale prefix) when the session cookie is absent or undecryptable. `RequireAuth` stays as the UX fallback. The backend still authorizes every call.
8. **Logout** calls the backend logout with the stored refresh token, so the session is revoked server side, then expires the cookie. A backend failure still clears the cookie.
9. **Mock mode** (`NEXT_PUBLIC_MOCK_DOMAINS=true`): the in-browser mock backend intercepts browser fetches, so the BFF routes never see them. Keep a single client code path: in mock mode, the auth client talks to mock handlers that mimic the BFF auth routes (user view only), and the mock API guard trusts a mock session marker instead of a bearer token. Mock sample accounts keep working. Document this in `docs/guide`.
10. **Backend.** No change expected: tokens still arrive in the JSON body. If a contract change turns out to be needed, stop and record it first.

Out of scope: OIDC sign-in (TL-163 phase 3), device binding (TL-166/167), the edge (TL-170 D4).

## 4. Verification and evidence (TL-115)

Run on an isolated local stack (its own compose project and volumes), with the real backend, web on `NEXT_PUBLIC_MOCK_DOMAINS=false`, and browser automation. Record the environment, the expected result and the actual result of each case:

1. Valid sign-in: the protected page shows the right user, and a protected API call succeeds.
2. Wrong password and unknown account: a generic error, and no password or token in console or network.
3. JS cannot read any token: `document.cookie` lacks the session cookie, `localStorage` and `sessionStorage` have no token, and no response body to the browser carries a token.
4. An access token that expires during use is refreshed by the BFF without the user noticing. Parallel requests at expiry do not revoke the session.
5. Reload keeps the session. A tampered or foreign cookie is rejected and redirects to sign-in.
6. A session revoked server side, or replaced by a second login (single-session policy): the next request is redirected to sign-in.
7. Logout revokes the backend session (the old refresh token fails) and clears the cookie. Back navigation shows no protected data.
8. A protected URL without a session is redirected before render. A forbidden route shows the 403 state.
9. A cross-origin `POST` to `/api/auth/refresh` and to any `/api` write is refused. An injected `Authorization` header is ignored.
10. The mock mode still signs in with the sample accounts.

Evidence goes to `docs/tasks/TL-115/evidence-native-sign-in.md` (trellis-web), as one table with screenshots referenced and no secrets. The decision record goes to `docs/tasks/TL-114/README.md`.

## 5. Order and branches

1. TL-114 on `feat/TL-114-native-session-bff` (trellis-web), from `main` after PR 19 is merged.
2. TL-115 runs on the finished TL-114 branch and adds its evidence doc there.
3. Gate: the AGENTS.md gate (`contracts:check`, typecheck, lint, format, test, i18n, build, budget). Add tooling-level tests only for the cookie crypto and the Origin check (they are security tooling); anything more needs the owner's go (T5).

## 6. Closing TL-112 (docs only, after TL-115)

Update `docs/tasks/TL-112/plan-authentication-user-fe-be.md` "Decisions requiring review" and its
README. Do not change Jira; the owner transitions it.

1. **Browser session storage:** decided as the encrypted cookie held by the BFF (TL-114). The
   decision record names the rejected server-session option and when to revisit it (go-live,
   TL-170).
2. **Verification-link routing:** check whether the verify page asks for an explicit submit
   before consuming the token. Record what exists. If it does not, note it as a follow-up; do not
   build it inside TL-114.
3. **OIDC browser login:** deferred to TL-163 phase 3 (Authorization Code + PKCE in the BFF). Out
   of this release.
4. **User management:** deferred to TL-127.
