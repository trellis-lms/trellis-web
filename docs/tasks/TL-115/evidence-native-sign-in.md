# TL-115 evidence: native sign-in through the BFF session

Run 2026-12-15, `trellis-web` on `feat/TL-115-native-sign-in-e2e`, backend on `feat/sprint-01-integration`
(unchanged). No screenshots: every check is an assertion. No token or secret appears here.

## Result (12 real-backend tests, 1 mock-mode test, all pass)

| Plan case                           | Test                   | Expected                                                                                                                                                                                                                                                     | Actual      | Result |
| ----------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- | ------ |
| 1 Valid sign-in                     | `1`                    | Protected page shows the user; `/api/auth/me` 200 with the same email; cookie HttpOnly, SameSite Lax, Path `/`                                                                                                                                               | As expected | Pass   |
| 2 Wrong password, unknown account   | `2`                    | Same generic message, same API answer (401 `INVALID_CREDENTIALS`), no `Set-Cookie`, no password or token in console or responses                                                                                                                             | As expected | Pass   |
| 3 JS cannot read a token            | `3`                    | `document.cookie` lacks the session cookie; storages and every response and console line carry no token; login answer has none                                                                                                                               | As expected | Pass   |
| 4 Expiry refresh                    | `4a`                   | Token expired (backend TTL 15 s, wait 17 s): reload triggers a 401, `/api/auth/refresh` 200, cookie rotated, user still shown                                                                                                                                | As expected | Pass   |
| 4 Early refresh                     | `4b`                   | Hint 30 s from expiry: refresh 200 before the request                                                                                                                                                                                                        | As expected | Pass   |
| 4 Parallel at expiry                | `4c`                   | Two tabs reload together after expiry: both stay signed in, no `REFRESH_TOKEN_INVALID` or `SESSION_REPLACED`, session valid after                                                                                                                            | As expected | Pass   |
| 5 Reload                            | `5a`                   | Session kept                                                                                                                                                                                                                                                 | As expected | Pass   |
| 5 Tampered or foreign cookie        | `5b`                   | `/api/auth/me` 401; protected page redirects to sign-in; cookie dropped                                                                                                                                                                                      | As expected | Pass   |
| 6 Replaced by second login          | `6`                    | Second login says `previousSessionReplaced`; first tab goes to sign-in; second session valid                                                                                                                                                                 | As expected | Pass   |
| 7 Sign-out                          | `7`                    | 204; cookie cleared; the old cookie replayed in a fresh context fails on `/api/auth/me` and `/api/auth/refresh` (401); Back shows no protected data                                                                                                          | As expected | Pass   |
| 8 Redirect before render, 403 state | `8`                    | Anonymous `GET /en/account` is a 307 to sign-in with no user data; member on `/en/admin` sees "You do not have access here"                                                                                                                                  | As expected | Pass   |
| 9 CSRF and injected header          | `9`                    | Foreign `Origin` on `/api/auth/refresh`, `/api/auth/logout` and a proxied write: 403 (`WEB_CROSS_SITE_REQUEST_REFUSED` for refresh), session untouched; a valid bearer of another account is ignored (still the cookie's user; no cookie plus bearer is 401) | As expected | Pass   |
| 10 Mock mode                        | `mock-session.spec.ts` | Sample account signs in, survives reload, no session cookie, signs out                                                                                                                                                                                       | As expected | Pass   |

Cookie size: `trellis-session=<sealed value>` is **278 bytes** with real tokens (browser limit 4096). Asserted in test `1`.

## Reproduce

Backend repo on `feat/sprint-01-integration`, JDK 21. Run in order; the Gradle build must finish before any Docker command. All values are committed dev defaults.

```bash
# 1. Build the backend jar (copy it, so a rebuild in the backend checkout cannot break the running jar)
cd ../trellis-backend && export JAVA_HOME=$(/usr/libexec/java_home -v 21)
./gradlew :trellis-app:bootJar -x test && cp trellis-app/build/libs/trellis-app-0.1.0-SNAPSHOT.jar /tmp/tl115-app.jar

# 2. Isolated Postgres 17 on 127.0.0.1:55432 (project tl115-e2e), from this repo
cd ../trellis-web
docker compose -p tl115-e2e -f e2e/real-backend/compose.yaml up -d --wait

# 3. One-shot setup (Liquibase), then the backend on 18080 (actuator 8081)
export SPRING_PROFILES_ACTIVE=dev TRELLIS_DB_URL=jdbc:postgresql://localhost:55432/trellis
TRELLIS_SETUP_ENABLED=true SPRING_MAIN_WEB_APPLICATION_TYPE=none java -jar /tmp/tl115-app.jar
SPRING_APPLICATION_JSON='{"trellis":{"rate-limit":{"policies":{"identity-login":"1000/PT1M"}}}}' \
TRELLIS_SERVER_PORT=18080 TRELLIS_MANAGEMENT_PORT=8081 \
TRELLIS_IDENTITY_ACCESS_TOKEN_TTL=PT15S TRELLIS_IDENTITY_SINGLE_SESSION_ENABLED=true \
  java -jar /tmp/tl115-app.jar &   # wait for: curl localhost:8081/actuator/health/readiness -> UP

# 4. Real-backend suite (Playwright starts the web dev server on 3115; backend URL defaults to http://localhost:18080, override with TRELLIS_BACKEND_URL)
TRELLIS_E2E_REAL_BACKEND=1 E2E_PORT=3115 npx playwright test

# 5. Mock-mode specs (default run; the real-backend specs skip)
npm run test:e2e -- e2e/tests/auth

# 6. Teardown: stop the backend process, then
docker compose -p tl115-e2e -f e2e/real-backend/compose.yaml down -v
```

Why these settings: events are `inmemory` (dev profile), so no Kafka. The 15 s token TTL makes expiry testable; the web host keeps its 900 s estimate so an expired token surfaces as a 401 and the refresh path runs. Single-session is on for case 6. The default `identity-login` limit (5 per minute per account) throttled the suite, so it is raised: configuration, not a defect.
Users are the backend dev seed (`reader`, `staff`), mapped to `USER_KEYS.MEMBER` and `ADMIN` in `e2e/data/users.ts` when `TRELLIS_E2E_REAL_BACKEND=1`.

Re-run 2026-12-15 after review fixes: real-backend 12/12 pass (about 1 min); mock `e2e/tests/auth` 3 pass, 12 skip, and the 2 pre-existing failures below. Gate on the web branch: `npm run typecheck`, `lint`, `format:check`, `npm test` (102 tests) pass. Teardown done: no `tl115` container, volume, network or process remains.

## Defects and findings

- No product defect found in TL-114 or the backend.
- Pre-existing, not caused by this work (they fail the same way on `feat/sprint-01-integration` and on `main`): in mock mode `e2e/tests/auth/security-boundary.spec.ts` and the "deep links" test in `protected-routes.spec.ts` fail, because the route gate and `/api/auth/me` 401 they expect only exist with the real BFF (the proxy skips the gate when `auth` is mocked). They need a follow-up: run them against the real backend or adapt them to mock mode.
- Not covered: refresh-token expiry (30 days) and a session revoked by an administrator; case 6 uses the single-session replacement only.
