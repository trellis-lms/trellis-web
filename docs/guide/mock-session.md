# Mock mode and the session

With `NEXT_PUBLIC_MOCK_DOMAINS` naming `auth` (the `npm run dev` default), the in-browser mock backend
answers `fetch` before it leaves the page. The BFF routes (`app/api/auth/*`, the proxy) and the
session cookie therefore never run. The client keeps a single code path anyway:

- `auth.api.ts` calls `/api/auth/login`, `refresh` and `logout` exactly as against the real BFF.
- `mocks/auth.handlers.ts` mimics those routes: the login answer is the user view plus
  `accessExpiresAt` (no token anywhere), refresh answers `accessExpiresAt`, logout and a successful
  password reset end the session.
- `mocks/mockSession.ts` is the stand-in for the httpOnly cookie: `trellis.mockSession` in
  `localStorage` holds `{userId, accessExpiresAt}`. Mock builds only, so a script reading it is
  acceptable; the real build never loads it.
- `mocks/guard.ts` authenticates from that marker, not from an `Authorization` header (none is sent).
  An expired marker answers 401 `TOKEN_EXPIRED`, so the browser-led refresh really runs (the mock
  access window is 5 minutes).
- The demo auto sign-in calls `signInMockUser(user)`. To use another sample account
  (`mocks/auth.seed.ts`), sign out and sign in through the form.
- `src/proxy.ts` skips the route gate when `auth` is mocked, because it cannot see `localStorage`.
  `RequireAuth` redirects signed-out visitors on the client instead.

When `auth` is not mocked (for example `NEXT_PUBLIC_MOCK_DOMAINS=notification`), the real BFF is
used and needs `TRELLIS_SESSION_SECRET` (`.env.development` has a dev-only one).
