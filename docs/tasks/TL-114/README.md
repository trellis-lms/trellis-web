# TL-114 — [FE] Connect native sign-in UI to backend session APIs

Jira: [TL-114](https://tama-nguyen.atlassian.net/browse/TL-114). Jira was not updated by this work.
QA companion: TL-115 (verification evidence, not part of this change). Builds on TL-112.
Repository status: implemented on `feat/TL-114-native-session-bff` (from `main` after PR #19), not pushed; gate green. TL-115 verification and the TL-112 closing docs are separate.
The owner authorized the implementation on 2026-12-15.

| Document                                                | Purpose / current status                                                                 | Affected areas                                                                      | Relevant commit             |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------- |
| [Native session in the BFF](plan-native-session-bff.md) | Plan and decision record: encrypted session cookie, BFF auth routes, browser-led refresh | `shared/api`, `app/api`, `entities/auth`, `proxy.ts`, mock backend, AGENTS.md, docs | see `git log` on the branch |

## Decision record (summary)

- The BFF holds both tokens in one AES-256-GCM encrypted httpOnly cookie. Browser JavaScript never
  sees a token. Chosen over tokens in `localStorage` and over an access token in JS memory: XSS reads both.
- Rejected for now: an opaque cookie plus a server-side session store. It gives instant revocation
  and no cookie crypto, but needs a store reachable from the BFF (Workers KV or a backend endpoint),
  and the project runs locally only while the web deploys to Workers. Revisit at go-live (TL-170).
- Refresh is led by the browser, serialized across tabs with Web Locks, because the backend treats a
  reused refresh token as replay and revokes the session.

## Implementation notes and deviations

- The backend returns no access-token expiry, so the BFF derives `accessExpiresAt` from
  `TRELLIS_ACCESS_TOKEN_TTL_SECONDS` (default 900, the backend default). A backend field would be
  more exact; the 401 `UNAUTHENTICATED` refresh path covers a wrong estimate.
- The refresh route answers only `accessExpiresAt` (no user view: the user does not change on
  refresh). The login route answers the user view, fetched from `/api/auth/me` with the new token.
- `/api/auth/reset-password` is also a BFF route: a reset ends the account's sessions, so success
  clears the cookie. Register, verify-email and forgot-password return no token and use the proxy.
- Mock mode: `docs/guide/mock-session.md`.
- The e2e `e2e/tests/auth/native-lifecycle.spec.ts` was rewritten for the cookie session in TL-115; evidence: [TL-115](../TL-115/evidence-native-sign-in.md).
